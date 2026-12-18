import "server-only";

import prisma from "@/app/lib/connections/prisma";
import getViewer from "@/app/lib/auth/getViewer";
import type { ViewerCampaign } from "@/app/lib/auth/Viewer";
import { DEFAULT_ITEMS_PER_PAGE } from "@/app/lib/config/constants";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";

import readSessionNotePage, {
  type SessionNotePage,
} from "./readSessionNotePage";
import SESSION_NOTE_ORDER from "./sessionNoteOrder";

export interface PlayerDiary extends SessionNotePage {
  /** The campaign whose diary this is: the one the player is viewing. */
  campaign: ViewerCampaign;
  /** The entry `?note=` asked for, when the player can read it; else null. */
  focusId: number | null;
}

/**
 * The player's read of a campaign's session diary (SPEC-039 §5.4, T3b): the
 * entries of the campaign they are viewing whose "Visibile ai giocatori" is
 * on, newest first, paged like the DM's.
 *
 * The scope is decided here, server-side, never by the caller: the campaign
 * is `getViewer`'s (memberships checked on every read, SPEC-022 §9) and the
 * switch is part of the query. `null` for anyone else — a DM, a player in no
 * campaign, no session — so a page that forgets to check still shows nothing.
 *
 * `noteId` (`?note=`, the link "Citato nelle sessioni" uses, T4) opens the
 * page that holds that entry. An entry the player cannot read is ignored,
 * exactly as one that does not exist: the first page opens, and nothing
 * tells the two apart.
 */
export default async function fetchPlayerDiary({
  page = 1,
  noteId = null,
}: {
  page?: number;
  noteId?: number | null;
} = {}): Promise<PlayerDiary | null> {
  const viewer = await getViewer();
  if (viewer?.kind !== "player" || viewer.campaign === null) return null;
  const campaign = viewer.campaign;
  const where = { campaignId: campaign.id, visibleToPlayers: true };

  try {
    let requestedPage = page;
    let focusId: number | null = null;
    if (noteId !== null) {
      const ids = await prisma.sessionNote.findMany({
        where,
        orderBy: [...SESSION_NOTE_ORDER],
        select: { id: true },
      });
      const index = ids.findIndex(({ id }) => id === noteId);
      if (index !== -1) {
        focusId = noteId;
        requestedPage = Math.floor(index / DEFAULT_ITEMS_PER_PAGE) + 1;
      }
    }
    return {
      ...(await readSessionNotePage(where, requestedPage)),
      campaign,
      focusId,
    };
  } catch (error) {
    throw toDatabaseError("fetching a campaign's diary for a player", error);
  }
}
