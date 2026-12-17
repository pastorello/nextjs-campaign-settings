import { z } from "zod";

import sessionNoteMeta from "@/app/lib/config/campaigns/sessionNoteMeta";
import { buildBespokeCreateSchema } from "../validation/buildBespokeEntitySchema";

/**
 * Every field of a session note, from `sessionNoteMeta` (SPEC-039 T3). The
 * form always sends the whole note, so create and update share it: create
 * adds the campaign, update the note's id.
 */
export const sessionNoteFieldsSchema =
  buildBespokeCreateSchema(sessionNoteMeta);

export const createSessionNoteSchema = sessionNoteFieldsSchema.extend({
  campaignId: z.number().int().positive(),
});

export const updateSessionNoteSchema = sessionNoteFieldsSchema.extend({
  id: z.number().int().positive(),
});

/** What the form sends: the note's fields, `playedOn` as `YYYY-MM-DD`. */
export interface SessionNoteFields {
  playedOn: string;
  title: string;
  worldDay: number | null;
  adventureId: number | null;
  /** Formatted text (ADR-0016); `null` or `""` = no body. */
  body: string | null;
  visibleToPlayers: boolean;
}

/** The validated fields, ready for Prisma's `data`. */
export function sessionNoteData(fields: Record<string, unknown>) {
  const { playedOn, title, worldDay, adventureId, body, visibleToPlayers } =
    fields as Omit<SessionNoteFields, "body"> & { body?: string };
  return {
    playedOn: new Date(`${playedOn}T00:00:00.000Z`),
    title,
    worldDay,
    adventureId,
    body: typeof body === "string" && body.trim() !== "" ? body : null,
    visibleToPlayers,
  };
}
