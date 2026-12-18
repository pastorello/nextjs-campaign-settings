import "server-only";

import prisma from "@/app/lib/connections/prisma";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";
import fieldError from "@/app/lib/data/validation/fieldError";
import type FieldErrors from "@/app/lib/definitions/types/FieldErrors";

/**
 * Refuses an adventure that is not one of the campaign's own (SPEC-039
 * §5.2: a session note's adventure is "one of the campaign's adventures").
 * `null` — no adventure — is always fine.
 */
export default async function adventureOutsideCampaign(
  adventureId: number | null,
  campaignId: number
): Promise<FieldErrors | null> {
  if (adventureId === null) return null;
  let adventure;
  try {
    adventure = await prisma.adventure.findUnique({
      where: { id: adventureId },
      select: { campaignId: true },
    });
  } catch (error) {
    throw toDatabaseError("looking up a session note's adventure", error);
  }
  return adventure?.campaignId === campaignId
    ? null
    : { adventureId: [fieldError("adventureNotInCampaign")] };
}
