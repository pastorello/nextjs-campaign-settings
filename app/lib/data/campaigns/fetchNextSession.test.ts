import { beforeEach, describe, expect, it, vi } from "vitest";

import DatabaseError from "@/app/lib/errors/DatabaseError";

const { findFirst } = vi.hoisted(() => ({ findFirst: vi.fn() }));
vi.mock("@/app/lib/connections/prisma", () => ({
  default: { campaign: { findFirst } },
}));

import fetchNextSession from "./fetchNextSession";

const adventure = (
  id: number,
  status: string,
  scenes = 0
): Record<string, unknown> => ({
  id,
  title: `Adventure ${id}`,
  status,
  position: id,
  _count: { scenes },
});

const row = (adventures: Record<string, unknown>[]) => ({
  id: 7,
  title: "Crown of Ash",
  currentDay: 400,
  currentHour: null,
  partySize: 4,
  adventures,
  _count: { members: 3 },
});

describe("fetchNextSession (SPEC-037 T5)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("reads the system's most recently updated campaign that is not archived", async () => {
    findFirst.mockResolvedValue(null);

    expect(await fetchNextSession("daggerheart")).toBeNull();
    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { system: "daggerheart", archivedAt: null },
        orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      })
    );
  });

  it("picks the first active adventure, before any planned one", async () => {
    findFirst.mockResolvedValue(
      row([
        adventure(1, "completed"),
        adventure(2, "planned"),
        adventure(3, "active", 4),
      ])
    );

    expect(await fetchNextSession("dnd5e")).toEqual({
      campaignId: 7,
      campaignTitle: "Crown of Ash",
      currentDay: 400,
      currentHour: null,
      adventure: {
        id: 3,
        title: "Adventure 3",
        status: "active",
        position: 3,
        sceneCount: 4,
      },
      adventureCount: 3,
      partySize: 4,
      playerCount: 3,
    });
  });

  it("falls back to the first planned adventure, then to none", async () => {
    findFirst.mockResolvedValue(
      row([adventure(1, "completed"), adventure(2, "planned")])
    );
    expect((await fetchNextSession("dnd5e"))?.adventure?.id).toBe(2);

    findFirst.mockResolvedValue(row([adventure(1, "completed")]));
    expect((await fetchNextSession("dnd5e"))?.adventure).toBeNull();
  });

  it("wraps a database failure", async () => {
    findFirst.mockRejectedValue(new Error("down"));

    await expect(fetchNextSession("dnd5e")).rejects.toBeInstanceOf(
      DatabaseError
    );
  });
});
