import { beforeEach, describe, expect, it, vi } from "vitest";

const { sessionNote } = vi.hoisted(() => ({
  sessionNote: { count: vi.fn(), findMany: vi.fn() },
}));
vi.mock("@/app/lib/connections/prisma", () => ({ default: { sessionNote } }));

import fetchSessionNotes from "./fetchSessionNotes";

const row = {
  id: 1,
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

describe("fetchSessionNotes (SPEC-039 T3)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionNote.count.mockResolvedValue(1);
    sessionNote.findMany.mockResolvedValue([row]);
  });

  it("reads the campaign's notes newest first, the date as a calendar day", async () => {
    const result = await fetchSessionNotes(3);

    expect(sessionNote.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { campaignId: 3 },
        orderBy: [{ playedOn: "desc" }, { createdAt: "desc" }, { id: "desc" }],
        skip: 0,
        take: 30,
      })
    );
    expect(result).toEqual({
      notes: [{ ...row, playedOn: "2026-12-12" }],
      page: 1,
      pageCount: 1,
      total: 1,
    });
  });

  it("pages at the list page size, clamping the page asked for", async () => {
    sessionNote.count.mockResolvedValue(61);

    expect((await fetchSessionNotes(3, 2)).page).toBe(2);
    expect(sessionNote.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ skip: 30, take: 30 })
    );

    const past = await fetchSessionNotes(3, 99);
    expect(past).toMatchObject({ page: 3, pageCount: 3 });

    expect((await fetchSessionNotes(3, 0)).page).toBe(1);
  });

  it("reads an empty diary as one page", async () => {
    sessionNote.count.mockResolvedValue(0);
    sessionNote.findMany.mockResolvedValue([]);

    expect(await fetchSessionNotes(3)).toEqual({
      notes: [],
      page: 1,
      pageCount: 1,
      total: 0,
    });
  });
});
