import { dashboardPath } from "@/i18n/dashboardPath";
import type GameSystem from "@/app/lib/definitions/GameSystem";

/** Who follows the link: the DM's diary and the player's are two pages. */
export type SessionNoteReader = "dm" | "player";

/**
 * Where one diary entry opens (SPEC-039 T4), for "Citato nelle sessioni":
 * for the DM, the campaign's "Note" tab; for a player, their "Diario" page
 * (T3b). Both read `?note=` to show the page holding the entry, open, and
 * both give each entry the `session-note-<id>` anchor. Locale-free: hand it
 * to next-intl's `Link`.
 */
export default function sessionNoteHref(
  system: GameSystem,
  reader: SessionNoteReader,
  note: { noteId: number; campaignId: number }
): string {
  const anchor = `note=${note.noteId}#session-note-${note.noteId}`;
  return reader === "dm"
    ? dashboardPath(system, `/campaign/${note.campaignId}?tab=notes&${anchor}`)
    : dashboardPath(system, `/diary?${anchor}`);
}
