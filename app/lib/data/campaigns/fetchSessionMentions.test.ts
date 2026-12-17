import { beforeEach, describe, expect, it, vi } from "vitest";

const { sessionNoteMention } = vi.hoisted(() => ({
  sessionNoteMention: { findMany: vi.fn() },
}));
vi.mock("@/app/lib/connections/prisma", () => ({
  default: { sessionNoteMention },
}));

import type VisibilityScope from "@/app/lib/data/visibility/VisibilityScope";
import fetchSessionMentions from "./fetchSessionMentions";

const dm: VisibilityScope = { kind: "all" };
const player = (campaignId: number | null): VisibilityScope => ({
  kind: "campaign",
  campaignId,
  zones: new Set(),
  pois: new Set(),
});

const mentionRow = (
  domain: string,
  recordId: number,
  noteId: number,
  playedOn: string
) => ({
  domain,
  recordId,
  note: {
    id: noteId,
    campaignId: 3,
    playedOn: new Date(`${playedOn}T00:00:00.000Z`),
    title: `Sessione ${noteId}`,
    campaign: { title: "La caduta di Kang" },
  },
});

describe("fetchSessionMentions (SPEC-039 T4)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionNoteMention.findMany.mockResolvedValue([]);
  });

  it("reads nothing for a page with no records", async () => {
    expect(await fetchSessionMentions([], "dnd5e", dm)).toEqual({});
    expect(sessionNoteMention.findMany).not.toHaveBeenCalled();
  });

  it("asks once for every record shown, grouped by domain, in the route's system, newest first", async () => {
    await fetchSessionMentions(
      [
        { domain: "npc", id: 4 },
        { domain: "npc", id: 5 },
        { domain: "npc", id: 4 },
        { domain: "places", id: 2 },
      ],
      "dnd5e",
      dm
    );

    expect(sessionNoteMention.findMany).toHaveBeenCalledTimes(1);
    expect(sessionNoteMention.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          OR: [
            { domain: "npc", recordId: { in: [4, 5] } },
            { domain: "places", recordId: { in: [2] } },
          ],
          note: { campaign: { system: "dnd5e" } },
        },
        orderBy: [
          { note: { playedOn: "desc" } },
          { note: { createdAt: "desc" } },
          { noteId: "desc" },
        ],
      })
    );
  });

  it("keys each record's entries, in the order read, the date as a calendar day", async () => {
    sessionNoteMention.findMany.mockResolvedValue([
      mentionRow("npc", 4, 12, "2026-12-12"),
      mentionRow("npc", 4, 9, "2026-11-28"),
      mentionRow("places", 2, 9, "2026-11-28"),
    ]);

    const result = await fetchSessionMentions(
      [
        { domain: "npc", id: 4 },
        { domain: "places", id: 2 },
      ],
      "dnd5e",
      dm
    );

    expect(result).toEqual({
      "npc:4": [
        {
          noteId: 12,
          campaignId: 3,
          campaignTitle: "La caduta di Kang",
          playedOn: "2026-12-12",
          title: "Sessione 12",
        },
        {
          noteId: 9,
          campaignId: 3,
          campaignTitle: "La caduta di Kang",
          playedOn: "2026-11-28",
          title: "Sessione 9",
        },
      ],
      "places:2": [expect.objectContaining({ noteId: 9 })],
    });
  });

  it("limits a player to their campaign's entries shared with players", async () => {
    await fetchSessionMentions([{ domain: "npc", id: 4 }], "dnd5e", player(3));

    const [args] = sessionNoteMention.findMany.mock.calls[0] as [
      { where: { note: unknown } },
    ];
    expect(args.where.note).toEqual({
      campaign: { system: "dnd5e" },
      campaignId: 3,
      visibleToPlayers: true,
    });
  });

  it("reads nothing for a player in no campaign", async () => {
    expect(
      await fetchSessionMentions(
        [{ domain: "npc", id: 4 }],
        "dnd5e",
        player(null)
      )
    ).toEqual({});
    expect(sessionNoteMention.findMany).not.toHaveBeenCalled();
  });

  it("wraps a database failure", async () => {
    sessionNoteMention.findMany.mockRejectedValue(new Error("boom"));

    await expect(
      fetchSessionMentions([{ domain: "npc", id: 4 }], "dnd5e", dm)
    ).rejects.toThrow(/session mentions/);
  });
});
