"use server";

import toFieldErrors from "@/app/lib/data/validation/toFieldErrors";
import prisma from "@/app/lib/connections/prisma";
import requireDm from "@/app/lib/auth/requireDm";
import MutationResult from "@/app/lib/definitions/types/MutationResult";
import DhSubclassFeature from "@/app/lib/definitions/interfaces/daggerheart/DhSubclassFeature";
import dhSubclassFeatureMeta from "@/app/lib/config/daggerheart/dhSubclassFeatureMeta";
import { buildBespokeUpdateSchema } from "../validation/buildBespokeEntitySchema";
import nextPosition from "../validation/nextPosition";
import { revalidateDashboard } from "@/app/lib/utils/revalidateDashboard";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";

/**
 * Updates one subclass feature's own fields, its tier included. A feature
 * moved to another tier goes to the end of that tier.
 */
export default async function updateDhSubclassFeature(
  formData: Partial<DhSubclassFeature> & { id: number }
): Promise<MutationResult> {
  await requireDm();

  const parsed = buildBespokeUpdateSchema(dhSubclassFeatureMeta).safeParse(
    formData
  );
  if (!parsed.success) {
    return { ok: false, errors: toFieldErrors(parsed.error) };
  }

  const { id, ...data } = parsed.data as Partial<
    Omit<DhSubclassFeature, "subclassId">
  > & { id: number };

  try {
    const position = data.tier && (await endOfNewTier(id, data.tier));
    await prisma.dhSubclassFeature.update({
      where: { id },
      data: { ...data, ...(position && { position }) },
    });
  } catch (error) {
    throw toDatabaseError("updating subclass feature", error);
  }

  revalidateDashboard("admin/subclasses");
  return { ok: true };
}

/** The end of the tier the feature moves to, or null when it stays put. */
async function endOfNewTier(
  id: number,
  tier: DhSubclassFeature["tier"]
): Promise<number | null> {
  const feature = await prisma.dhSubclassFeature.findUnique({
    where: { id },
    select: { subclassId: true, tier: true },
  });
  if (!feature || feature.tier === String(tier)) return null;
  return nextPosition(
    await prisma.dhSubclassFeature.aggregate({
      where: { subclassId: feature.subclassId, tier },
      _max: { position: true },
    })
  );
}
