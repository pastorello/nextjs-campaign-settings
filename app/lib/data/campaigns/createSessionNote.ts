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
  createSessionNoteSchema,
  sessionNoteData,
  type SessionNoteFields,
} from "./sessionNoteSchema";
import sessionNoteMentions from "./sessionNoteMentions";

export interface CreateSessionNoteInput extends SessionNoteFields {
  campaignId: number;
}

/**
 * Adds an entry to a campaign's session diary (SPEC-039 §5.2, T3).
 * DM-only, validated by `sessionNoteMeta`'s validators (the body is
 * sanitised there). The note and its mention rows (ADR-0026), derived from
 * the sanitised body, are written in one statement, so neither exists
 * without the other.
 */
export default async function createSessionNote(
  input: CreateSessionNoteInput
): Promise<MutationResult> {
  await requireDm();

  const parsed = createSessionNoteSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, errors: toFieldErrors(parsed.error) };
  }
  // The schema is built from a runtime field list, so its output type is
  // widened; `campaignId` is the one key this file adds itself.
  const { campaignId } = parsed.data as { campaignId: number };
  const data = sessionNoteData(parsed.data);

  let campaign;
  try {
    campaign = await prisma.campaign.findUnique({
      where: { id: campaignId },
      select: { id: true },
    });
  } catch (error) {
    throw toDatabaseError("looking up a session note's campaign", error);
  }
  if (!campaign) {
    return {
      ok: false,
      errors: { campaignId: [fieldError("campaignNotFound")] },
    };
  }

  const adventureErrors = await adventureOutsideCampaign(
    data.adventureId,
    campaignId
  );
  if (adventureErrors) return { ok: false, errors: adventureErrors };

  try {
    await prisma.sessionNote.create({
      data: {
        ...data,
        campaignId,
        mentions: { create: sessionNoteMentions(data.body) },
      },
    });
  } catch (error) {
    throw toDatabaseError("creating a session note", error);
  }

  revalidateDashboard("campaign/[campaignId]");
  return { ok: true };
}
