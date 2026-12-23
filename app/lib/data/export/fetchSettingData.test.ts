import { beforeEach, describe, expect, it, vi } from "vitest";

import { auth } from "@/auth";
import { UnauthorizedError } from "@/app/lib/auth/requireDm";
import DatabaseError from "@/app/lib/errors/DatabaseError";
import PageType from "@/app/lib/definitions/types/PageType";

vi.mock("@/auth", () => ({ auth: vi.fn() }));

const { prisma, fetchAllListItems, fetchOptionBundle } = vi.hoisted(() => {
  const table = () => ({ findMany: vi.fn().mockResolvedValue([]) });
  return {
    prisma: {
      npc: table(),
      deities: table(),
      zone: table(),
      poi: table(),
      recordImage: table(),
      dhClassFeature: table(),
      dhSubclassFeature: table(),
      dhAdversaryExperience: table(),
      dhAdversaryFeature: table(),
      dhEnvironmentFeature: table(),
    },
    fetchAllListItems: vi.fn(),
    fetchOptionBundle: vi.fn(),
  };
});
vi.mock("@/app/lib/connections/prisma", () => ({ default: prisma }));
vi.mock("@/app/lib/data/export/fetchAllListItems", () => ({
  default: fetchAllListItems,
}));
vi.mock("@/app/lib/data/options/fetchOptionBundle", () => ({
  default: fetchOptionBundle,
}));

import fetchSettingData from "./fetchSettingData";

const rowsFor: Partial<Record<PageType, Record<string, unknown>[]>> = {};

describe("fetchSettingData (SPEC-033 T3)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({
      user: { name: "dm", role: "dm" },
    } as never);
    for (const key of Object.keys(rowsFor)) delete rowsFor[key as PageType];
    fetchAllListItems.mockImplementation((pageType: PageType) =>
      Promise.resolve((rowsFor[pageType] ?? []).map((row) => ({ ...row })))
    );
    fetchOptionBundle.mockResolvedValue({});
    for (const table of Object.values(prisma)) {
      table.findMany.mockResolvedValue([]);
    }
  });

  it("refuses an unauthenticated request and a player, reading nothing", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    await expect(fetchSettingData()).rejects.toBeInstanceOf(UnauthorizedError);

    vi.mocked(auth).mockResolvedValue({
      user: { name: "p", role: "player" },
    } as never);
    await expect(fetchSettingData()).rejects.toThrow();
    expect(fetchAllListItems).not.toHaveBeenCalled();
    expect(prisma.zone.findMany).not.toHaveBeenCalled();
  });

  it("reads every domain through its list reader, unfiltered", async () => {
    const data = await fetchSettingData();
    for (const pageType of Object.values(PageType)) {
      expect(fetchAllListItems).toHaveBeenCalledWith(pageType, {});
      expect(data.domains[pageType]).toEqual([]);
      expect(data.bundles[pageType]).toEqual({});
    }
  });

  it("attaches each NPC's location, null when it has none", async () => {
    rowsFor[PageType.Npc] = [
      { id: 1, name: "Aldo" },
      { id: 2, name: "Bea" },
    ];
    prisma.npc.findMany.mockResolvedValue([{ id: 1, zoneId: 4, poiId: 9 }]);

    const { domains } = await fetchSettingData();
    expect(domains[PageType.Npc]).toEqual([
      { id: 1, name: "Aldo", zoneId: 4, poiId: 9 },
      { id: 2, name: "Bea", zoneId: null, poiId: null },
    ]);
  });

  it("attaches inline collections in position order, without their parent key", async () => {
    rowsFor[PageType.DhAdversary] = [{ id: 7, name: "Wolf" }];
    prisma.dhAdversaryExperience.findMany.mockResolvedValue([
      { adversaryId: 7, position: 1, name: "Tracker", bonus: 2 },
    ]);
    prisma.dhAdversaryFeature.findMany.mockResolvedValue([
      {
        adversaryId: 7,
        position: 1,
        kind: "action",
        fear: false,
        name: "Bite",
        text: "<p>x</p>",
      },
    ]);

    const { domains } = await fetchSettingData();
    expect(domains[PageType.DhAdversary][0]).toEqual({
      id: 7,
      name: "Wolf",
      experiences: [{ position: 1, name: "Tracker", bonus: 2 }],
      features: [
        {
          position: 1,
          kind: "action",
          fear: false,
          name: "Bite",
          text: "<p>x</p>",
        },
      ],
    });
    expect(prisma.dhAdversaryFeature.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [{ adversaryId: "asc" }, { position: "asc" }, { id: "asc" }],
      })
    );
  });

  it("reads only the record images the rows and places name", async () => {
    rowsFor[PageType.Faction] = [{ id: 1, name: "Gilda", imageId: 3 }];
    prisma.zone.findMany.mockResolvedValue([
      { id: 1, title: "Kang", imageId: 8 },
    ]);

    await fetchSettingData();
    expect(prisma.recordImage.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: { in: [3, 8] } } })
    );
  });

  it("wraps a failed query of its own as a database error", async () => {
    prisma.poi.findMany.mockRejectedValue(new Error("boom"));
    await expect(fetchSettingData()).rejects.toBeInstanceOf(DatabaseError);
  });
});
