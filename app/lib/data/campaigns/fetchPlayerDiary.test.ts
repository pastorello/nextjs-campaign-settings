import { beforeEach, describe, expect, it, vi } from "vitest";

const { sessionNote, getViewer } = vi.hoisted(() => ({
  sessionNote: { count: vi.fn(), findMany: vi.fn() },
  getViewer: vi.fn(),
}));
vi.mock("@/app/lib/connections/prisma", () => ({ default: { sessionNote } }));
vi.mock("@/app/lib/auth/getViewer", () => ({ default: getViewer }));

import fetchPlayerDiary from "./fetchPlayerDiary";

const campaign = { id: 3, title: "La Marca", system: "dnd5e" as const };
const player = {
  kind: "player" as const,
  userId: "p1",
  campaigns: [campaign],
  campaign,
};

const row = {
  id: 7,
  campaignId: 3,
  adventureId: null,
  playedOn: new Date("2026-12-12T00:00:00.000Z"),
  worldDay: null,
  title: "Sessione 1",
  body: null,
  visibleToPlayers: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("fetchPlayerDiary (SPEC-039 T3b)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getViewer.mockResolvedValue(player);
    sessionNote.count.mockResolvedValue(1);
    sessionNote.findMany.mockResolvedValue([row]);
  });

  it("reads only the shared entries of the campaign the player is viewing", async () => {
    const diary = await fetchPlayerDiary();

    const where = { campaignId: 3, visibleToPlayers: true };
    expect(sessionNote.count).toHaveBeenCalledWith({ where });
    expect(sessionNote.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where,
        orderBy: [{ playedOn: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      })
    );
    expect(diary).toEqual({
      notes: [{ ...row, playedOn: "2026-12-12" }],
      page: 1,
      pageCount: 1,
      total: 1,
      campaign,
      focusId: null,
    });
  });

  it.each([
    ["a DM", { kind: "dm", userId: "dm" }],
    ["a player in no campaign", { ...player, campaigns: [], campaign: null }],
    ["no session", null],
  ])("reads nothing for %s", async (_, viewer) => {
    getViewer.mockResolvedValue(viewer);

    expect(await fetchPlayerDiary()).toBeNull();
    expect(sessionNote.count).not.toHaveBeenCalled();
    expect(sessionNote.findMany).not.toHaveBeenCalled();
  });

  it("opens the page that holds the entry asked for", async () => {
    // 45 shared entries, the asked-for one 40th: page 2 at 30 a page.
    const ids = Array.from({ length: 45 }, (_, index) => ({ id: index + 100 }));
    sessionNote.findMany.mockResolvedValueOnce(ids);
    sessionNote.count.mockResolvedValue(45);

    const diary = await fetchPlayerDiary({ noteId: 139 });

    expect(sessionNote.findMany).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        where: { campaignId: 3, visibleToPlayers: true },
        select: { id: true },
      })
    );
    expect(sessionNote.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ skip: 30, take: 30 })
    );
    expect(diary).toMatchObject({ page: 2, focusId: 139 });
  });

  // A hidden entry, another campaign's or a missing one look the same.
  it("ignores an entry the player cannot read and opens the page asked for", async () => {
    sessionNote.findMany.mockResolvedValueOnce([{ id: 100 }]);

    const diary = await fetchPlayerDiary({ page: 1, noteId: 999 });

    expect(diary).toMatchObject({ page: 1, focusId: null });
  });
});
