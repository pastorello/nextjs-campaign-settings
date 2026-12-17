import toDatabaseError from "@/app/lib/errors/toDatabaseError";

import readSessionNotePage, {
  type SessionNotePage,
} from "./readSessionNotePage";

export type { SessionNotePage };

/**
 * One page of a campaign's session diary (SPEC-039 §5.2, T3), newest first:
 * by date played, then by creation (§5, two notes on one date). Paged at
 * `ListPage`'s page size. The DM's read: every entry, shared or not (the
 * player's scoped read is `fetchPlayerDiary`, T3b).
 */
export default async function fetchSessionNotes(
  campaignId: number,
  requestedPage = 1
): Promise<SessionNotePage> {
  try {
    return await readSessionNotePage({ campaignId }, requestedPage);
  } catch (error) {
    throw toDatabaseError("fetching a campaign's session notes", error);
  }
}
