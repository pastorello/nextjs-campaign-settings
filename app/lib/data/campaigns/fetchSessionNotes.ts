import prisma from "@/app/lib/connections/prisma";
import { DEFAULT_ITEMS_PER_PAGE } from "@/app/lib/config/constants";
import type SessionNote from "@/app/lib/definitions/interfaces/campaign/SessionNote";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";

export interface SessionNotePage {
  notes: SessionNote[];
  /** The page shown — the one asked for, clamped to the last. */
  page: number;
  /** At least 1, so an empty diary still reads as one page. */
  pageCount: number;
  /** Every note the campaign has: "Sessione N" counts from it. */
  total: number;
}

/**
 * One page of a campaign's session diary (SPEC-039 §5.2, T3), newest first:
 * by date played, then by creation (§5, two notes on one date). Paged at
 * `ListPage`'s page size. The DM's read: every entry, shared or not (the
 * player's scoped read is T3b's).
 */
export default async function fetchSessionNotes(
  campaignId: number,
  requestedPage = 1
): Promise<SessionNotePage> {
  try {
    const total = await prisma.sessionNote.count({ where: { campaignId } });
    const pageCount = Math.max(1, Math.ceil(total / DEFAULT_ITEMS_PER_PAGE));
    const page = Math.min(
      Math.max(1, Math.trunc(requestedPage) || 1),
      pageCount
    );
    const rows = await prisma.sessionNote.findMany({
      where: { campaignId },
      orderBy: [{ playedOn: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * DEFAULT_ITEMS_PER_PAGE,
      take: DEFAULT_ITEMS_PER_PAGE,
      select: {
        id: true,
        campaignId: true,
        adventureId: true,
        playedOn: true,
        worldDay: true,
        title: true,
        body: true,
        visibleToPlayers: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    return {
      notes: rows.map((row) => ({
        ...row,
        // A `date` column comes back as UTC midnight; the day is the fact.
        playedOn: row.playedOn.toISOString().slice(0, 10),
      })),
      page,
      pageCount,
      total,
    };
  } catch (error) {
    throw toDatabaseError("fetching a campaign's session notes", error);
  }
}
