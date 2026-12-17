"use server";

import requireDm from "@/app/lib/auth/requireDm";
import prisma from "@/app/lib/connections/prisma";
import fieldError from "@/app/lib/data/validation/fieldError";
import toFieldErrors from "@/app/lib/data/validation/toFieldErrors";
import type MutationResult from "@/app/lib/definitions/types/MutationResult";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";
import { revalidateDashboard } from "@/app/lib/utils/revalidateDashboard";
import adventureOutsideCampaign from "./adventureOutsideCampaign";
import {
  sessionNoteData,
  updateSessionNoteSchema,
  type SessionNoteFields,
} from "./sessionNoteSchema";
import sessionNoteMentions from "./sessionNoteMentions";

export interface UpdateSessionNoteInput extends SessionNoteFields {
  id: number;
}

/**
 * Saves an edited diary entry (SPEC-039 §5.2, T3). DM-only and validated
 * like `createSessionNote`. Its mention rows are rebuilt from the new,
 * sanitised body in the same statement that writes it (ADR-0026): every
 * old row goes, the body's links come back, so a link removed from the body
 * stops listing the note on its record.
 */
export default async function updateSessionNote(
  input: UpdateSessionNoteInput
): Promise<MutationResult> {
  await requireDm();

  const parsed = updateSessionNoteSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, errors: toFieldErrors(parsed.error) };
  }
  const { id } = parsed.data as { id: number };
  const data = sessionNoteData(parsed.data);

  let note;
  try {
    note = await prisma.sessionNote.findUnique({
      where: { id },
      select: { campaignId: true },
    });
  } catch (error) {
    throw toDatabaseError("looking up a session note", error);
  }
  if (!note) {
    return { ok: false, errors: { id: [fieldError("sessionNoteNotFound")] } };
  }

  const adventureErrors = await adventureOutsideCampaign(
    data.adventureId,
    note.campaignId
  );
  if (adventureErrors) return { ok: false, errors: adventureErrors };

  try {
    await prisma.sessionNote.update({
      where: { id },
      data: {
        ...data,
        mentions: {
          deleteMany: {},
          create: sessionNoteMentions(data.body),
        },
      },
    });
  } catch (error) {
    throw toDatabaseError("updating a session note", error);
  }

  revalidateDashboard("campaign/[campaignId]");
  return { ok: true };
}
