import "server-only";

import prisma from "@/app/lib/connections/prisma";
import { DEFAULT_ITEMS_PER_PAGE } from "@/app/lib/config/constants";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";

import readSessionNotePage, {
  type SessionNotePage as NotePage,
} from "./readSessionNotePage";
import SESSION_NOTE_ORDER from "./sessionNoteOrder";

export interface SessionNotePage extends NotePage {
  /** The entry `?note=` asked for, when it is the campaign's; else null. */
  openNoteId: number | null;
}

/**
 * One page of a campaign's session diary (SPEC-039 §5.2, T3), newest first:
 * by date played, then by creation (§5, two notes on one date). Paged at
 * `ListPage`'s page size. The DM's read: every entry, shared or not (the
 * player's scoped read is `fetchPlayerDiary`, T3b).
 *
 * `noteId` (`?note=`, the link "Citato nelle sessioni" uses, T4) asks for
 * the page that holds that entry instead of `requestedPage`, and reports it
 * as `openNoteId`. An id that is not this campaign's is ignored.
 */
export default async function fetchSessionNotes(
  campaignId: number,
  requestedPage = 1,
  noteId: number | null = null
): Promise<SessionNotePage> {
  const where = { campaignId };
  try {
    let page = requestedPage;
    let openNoteId: number | null = null;
    if (noteId !== null) {
      const ids = await prisma.sessionNote.findMany({
        where,
        orderBy: [...SESSION_NOTE_ORDER],
        select: { id: true },
      });
      const index = ids.findIndex(({ id }) => id === noteId);
      if (index !== -1) {
        openNoteId = noteId;
        page = Math.floor(index / DEFAULT_ITEMS_PER_PAGE) + 1;
      }
    }
    return { ...(await readSessionNotePage(where, page)), openNoteId };
  } catch (error) {
    throw toDatabaseError("fetching a campaign's session notes", error);
  }
}
