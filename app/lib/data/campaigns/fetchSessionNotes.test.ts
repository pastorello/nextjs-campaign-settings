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
      openNoteId: null,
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
      openNoteId: null,
    });
  });

  it("shows the page holding the entry asked for, open (SPEC-039 T4)", async () => {
    sessionNote.count.mockResolvedValue(61);
    const ids = Array.from({ length: 61 }, (_, index) => ({ id: 100 + index }));
    sessionNote.findMany.mockImplementation((args: { select: object }) =>
      Promise.resolve(
        "id" in args.select && !("title" in args.select) ? ids : [row]
      )
    );

    // The 45th entry, newest first: the second page of 30.
    const result = await fetchSessionNotes(3, 1, 144);

    expect(result).toMatchObject({ page: 2, openNoteId: 144 });
    expect(sessionNote.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ skip: 30, take: 30 })
    );
  });

  it("ignores an entry that is not the campaign's", async () => {
    sessionNote.count.mockResolvedValue(61);
    sessionNote.findMany.mockImplementation((args: { select: object }) =>
      Promise.resolve("title" in args.select ? [row] : [{ id: 1 }])
    );

    expect(await fetchSessionNotes(3, 2, 999)).toMatchObject({
      page: 2,
      openNoteId: null,
    });
  });
});
