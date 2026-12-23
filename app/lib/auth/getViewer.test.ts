import { beforeEach, describe, expect, it, vi } from "vitest";

import { auth } from "@/auth";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
const { findMany, findFirst, cookieValue, previewValue } = vi.hoisted(() => ({
  findMany: vi.fn(),
  findFirst: vi.fn(),
  previewValue: { current: undefined as string | undefined },
  cookieValue: { current: undefined as string | undefined },
}));
vi.mock("@/app/lib/connections/prisma", () => ({
  default: { campaign: { findMany, findFirst } },
}));
vi.mock("next/headers", () => ({
  cookies: () =>
    Promise.resolve({
      get: (name: string) => {
        const { current } =
          name === "campaign-preview" ? previewValue : cookieValue;
        return current === undefined ? undefined : { value: current };
      },
    }),
}));

import getViewer from "./getViewer";

const ashes = { id: 1, title: "Ashes", system: "dnd5e" };
const embers = { id: 2, title: "Embers", system: "daggerheart" };

describe("getViewer (SPEC-022 T7)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cookieValue.current = undefined;
    previewValue.current = undefined;
    findMany.mockResolvedValue([ashes, embers]);
  });

  it("is null without a session", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);

    await expect(getViewer()).resolves.toBeNull();
  });

  it("is the DM, without reading any campaign", async () => {
    vi.mocked(auth).mockResolvedValue({
      user: { id: "dm", role: "dm" },
    } as never);

    await expect(getViewer()).resolves.toEqual({ kind: "dm", userId: "dm" });
    expect(findMany).not.toHaveBeenCalled();
    expect(findFirst).not.toHaveBeenCalled();
  });

  describe("a DM with a preview cookie (SPEC-045)", () => {
    beforeEach(() => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "dm", role: "dm" },
      } as never);
      previewValue.current = "2";
      findFirst.mockResolvedValue(embers);
    });

    it("reads as a player of that campaign alone", async () => {
      await expect(getViewer()).resolves.toEqual({
        kind: "player",
        userId: "dm",
        campaigns: [embers],
        campaign: embers,
        preview: true,
      });
      expect(findMany).not.toHaveBeenCalled();
    });

    // `findFirst` answers null for both: the query asks for an active one.
    it("is the DM again when the campaign is archived or gone", async () => {
      findFirst.mockResolvedValue(null);

      await expect(getViewer()).resolves.toEqual({ kind: "dm", userId: "dm" });
      expect(findFirst).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 2, archivedAt: null } })
      );
    });

    it("is the DM when the value is malformed", async () => {
      previewValue.current = "2; drop";

      await expect(getViewer()).resolves.toEqual({ kind: "dm", userId: "dm" });
      expect(findFirst).not.toHaveBeenCalled();
    });

    // Falling back to the DM's view would pass for what the players see.
    it("fails, rather than widening, when the database cannot be read", async () => {
      findFirst.mockRejectedValue(new Error("down"));

      await expect(getViewer()).rejects.toThrow();
    });
  });

  describe("a player", () => {
    beforeEach(() => {
      vi.mocked(auth).mockResolvedValue({
        user: { id: "p", role: "player" },
      } as never);
    });

    it("views their first campaign by default", async () => {
      await expect(getViewer()).resolves.toEqual({
        kind: "player",
        userId: "p",
        campaigns: [ashes, embers],
        campaign: ashes,
      });
      expect(findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { members: { some: { id: "p" } }, archivedAt: null },
        })
      );
    });

    it("views the campaign the cookie names, when they are in it", async () => {
      cookieValue.current = "2";

      await expect(getViewer()).resolves.toMatchObject({ campaign: embers });
    });

    // The cookie is a preference: one naming another table's campaign
    // must not show that campaign.
    it("ignores a cookie naming a campaign they are not in", async () => {
      cookieValue.current = "99";

      await expect(getViewer()).resolves.toMatchObject({ campaign: ashes });
    });

    // SPEC-045: the preview narrows a DM's view and never touches a player's.
    it.each(["2", "99"])(
      "is unaffected by a preview cookie naming campaign %s",
      async (value) => {
        previewValue.current = value;
        findFirst.mockResolvedValue({ ...embers, id: Number(value) });

        await expect(getViewer()).resolves.toEqual({
          kind: "player",
          userId: "p",
          campaigns: [ashes, embers],
          campaign: ashes,
        });
        expect(findFirst).not.toHaveBeenCalled();
      }
    );

    it("views nothing when they play in no campaign", async () => {
      findMany.mockResolvedValue([]);

      await expect(getViewer()).resolves.toMatchObject({
        campaigns: [],
        campaign: null,
      });
    });
  });
});
