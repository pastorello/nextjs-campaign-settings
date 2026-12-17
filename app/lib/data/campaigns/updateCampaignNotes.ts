"use server";

import requireDm from "@/app/lib/auth/requireDm";
import prisma from "@/app/lib/connections/prisma";
import campaignMeta from "@/app/lib/config/campaigns/campaignMeta";
import CampaignMetaField from "@/app/lib/definitions/enums/campaign/CampaignMetaField";
import fieldError from "@/app/lib/data/validation/fieldError";
import toFieldErrors from "@/app/lib/data/validation/toFieldErrors";
import { campaignIdSchema } from "@/app/lib/data/validation/campaignIdSchema";
import type MutationResult from "@/app/lib/definitions/types/MutationResult";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";
import { revalidateDashboard } from "@/app/lib/utils/revalidateDashboard";

const updateCampaignNotesSchema = campaignIdSchema.extend({
  notes: campaignMeta[CampaignMetaField.notes].validator,
});

export interface UpdateCampaignNotesInput {
  campaignId: number;
  /** Formatted text (ADR-0016); `null` or `""` clears the notes. */
  notes: string | null;
}

/**
 * Saves the campaign's own notes (SPEC-039 §5.1, T2) — the DM's scratchpad
 * on the campaign page's "Note" tab, edited in place rather than through the
 * campaign form. DM-only (`requireDm()`), validated and sanitised by
 * `campaignMeta.notes`'s own validator. An empty editor clears the column.
 */
export default async function updateCampaignNotes(
  input: UpdateCampaignNotesInput
): Promise<MutationResult> {
  await requireDm();

  const parsed = updateCampaignNotesSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, errors: toFieldErrors(parsed.error) };
  }
  const { campaignId } = parsed.data;
  // The validator turns `null` into `undefined`; both, and an empty editor's
  // `""`, store no notes at all.
  const notes =
    typeof parsed.data.notes === "string" && parsed.data.notes.trim() !== ""
      ? parsed.data.notes
      : null;

  try {
    const { count } = await prisma.campaign.updateMany({
      where: { id: campaignId },
      data: { notes },
    });
    if (count === 0) {
      return {
        ok: false,
        errors: { campaignId: [fieldError("campaignNotFound")] },
      };
    }
  } catch (error) {
    throw toDatabaseError("updating the campaign's notes", error);
  }

  revalidateDashboard("campaign/[campaignId]");
  return { ok: true };
}
