import "server-only";

import prisma from "@/app/lib/connections/prisma";
import { DEFAULT_ITEMS_PER_PAGE } from "@/app/lib/config/constants";
import type { Prisma } from "@/generated/prisma/client";
import SESSION_NOTE_ORDER from "./sessionNoteOrder";
import type SessionNote from "@/app/lib/definitions/interfaces/campaign/SessionNote";

export interface SessionNotePage {
  notes: SessionNote[];
  /** The page shown — the one asked for, clamped to the last. */
  page: number;
  /** At least 1, so an empty diary still reads as one page. */
  pageCount: number;
  /** Every note `where` matches: "Sessione N" counts from it. */
  total: number;
}

/**
 * One page of the session notes `where` matches, newest first, paged at
 * `ListPage`'s page size. The shared read behind the DM's diary
 * (`fetchSessionNotes`) and the player's (`fetchPlayerDiary`); each caller
 * owns its `where`, which is the whole of the scoping. Errors are the
 * caller's to wrap.
 */
export default async function readSessionNotePage(
  where: Prisma.sessionNoteWhereInput,
  requestedPage: number
): Promise<SessionNotePage> {
  const total = await prisma.sessionNote.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / DEFAULT_ITEMS_PER_PAGE));
  const page = Math.min(Math.max(1, Math.trunc(requestedPage) || 1), pageCount);
  const rows = await prisma.sessionNote.findMany({
    where,
    orderBy: [...SESSION_NOTE_ORDER],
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
}
