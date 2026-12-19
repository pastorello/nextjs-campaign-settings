import type { SessionNoteFields } from "@/app/lib/data/campaigns/sessionNoteSchema";
import sessionNoteMeta from "@/app/lib/config/campaigns/sessionNoteMeta";
import SessionNoteMetaField from "@/app/lib/definitions/enums/campaign/SessionNoteMetaField";
import type SessionNote from "@/app/lib/definitions/interfaces/campaign/SessionNote";

/** A select's "none" entry: no adventure. */
export const NONE = 0;

/** A diary entry as the form edits it. */
export interface SessionNoteDraft {
  playedOn: string;
  title: string;
  hasWorldDay: boolean;
  worldDay: number | null;
  adventureId: number;
  body: string;
  visibleToPlayers: boolean;
}

/** Today as `<input type="date">` writes it, in the browser's own zone. */
function todayIso(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * The entry to edit, or a new one: played today, titled `defaultTitle`,
 * on the campaign's current day, visible to the players (§9.6).
 */
export function toSessionNoteDraft(
  note: SessionNote | undefined,
  defaultTitle: string,
  currentDay: number | null
): SessionNoteDraft {
  const worldDay = note ? note.worldDay : currentDay;
  return {
    playedOn: note?.playedOn ?? todayIso(),
    title: note?.title ?? defaultTitle,
    hasWorldDay: worldDay !== null,
    worldDay,
    adventureId: note?.adventureId ?? NONE,
    body: note?.body ?? "",
    visibleToPlayers:
      note?.visibleToPlayers ??
      sessionNoteMeta[SessionNoteMetaField.visibleToPlayers].defaultValue,
  };
}

/** The fields a save writes; no in-world day when no date system exists. */
export function sessionNoteFields(
  draft: SessionNoteDraft,
  canDate: boolean
): SessionNoteFields {
  const { hasWorldDay, worldDay, adventureId, body, ...rest } = draft;
  return {
    ...rest,
    worldDay: canDate && hasWorldDay ? worldDay : null,
    adventureId: adventureId === NONE ? null : adventureId,
    body: body.trim() === "" ? null : body,
  };
}
