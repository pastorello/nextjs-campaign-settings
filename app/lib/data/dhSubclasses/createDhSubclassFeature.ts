"use server";

import { z } from "zod";

import toFieldErrors from "@/app/lib/data/validation/toFieldErrors";
import prisma from "@/app/lib/connections/prisma";
import requireDm from "@/app/lib/auth/requireDm";
import MutationResult from "@/app/lib/definitions/types/MutationResult";
import DhSubclassFeature from "@/app/lib/definitions/interfaces/daggerheart/DhSubclassFeature";
import dhSubclassFeatureMeta from "@/app/lib/config/daggerheart/dhSubclassFeatureMeta";
import { buildOrderedRowCreateSchema } from "../validation/buildBespokeEntitySchema";
import nextPosition from "../validation/nextPosition";
import { revalidateDashboard } from "@/app/lib/utils/revalidateDashboard";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";

/**
 * Adds a feature to one of a subclass's tiers (SPEC-021 §5.5, ADR-0011).
 * `subclassId` comes from the subclass the inline editor is open on;
 * the new feature goes to the end of its tier.
 */
export default async function createDhSubclassFeature(
  formData: Omit<DhSubclassFeature, "id" | "position">
): Promise<MutationResult> {
  await requireDm();

  const parsed = buildOrderedRowCreateSchema(dhSubclassFeatureMeta)
    .extend({ subclassId: z.coerce.number().int().positive() })
    .safeParse(formData);
  if (!parsed.success) {
    return { ok: false, errors: toFieldErrors(parsed.error) };
  }

  // Read from `parsed.data` (TD-122); the assertion narrows the widened type.
  const { subclassId, tier, name, text } = parsed.data as Omit<
    DhSubclassFeature,
    "id" | "position"
  >;

  try {
    const position = nextPosition(
      await prisma.dhSubclassFeature.aggregate({
        where: { subclassId, tier },
        _max: { position: true },
      })
    );
    await prisma.dhSubclassFeature.create({
      data: { subclassId, tier, position, name, text },
    });
  } catch (error) {
    throw toDatabaseError("creating subclass feature", error);
  }

  revalidateDashboard("admin/subclasses");
  return { ok: true };
}
