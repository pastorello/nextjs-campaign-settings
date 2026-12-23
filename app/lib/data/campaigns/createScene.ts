"use server";

import toFieldErrors from "@/app/lib/data/validation/toFieldErrors";
import prisma from "@/app/lib/connections/prisma";
import requireDm from "@/app/lib/auth/requireDm";
import MutationResult from "@/app/lib/definitions/types/MutationResult";
import Scene from "@/app/lib/definitions/interfaces/campaign/Scene";
import sceneMeta from "@/app/lib/config/campaigns/sceneMeta";
import { buildOrderedRowCreateSchema } from "../validation/buildBespokeEntitySchema";
import nextPosition from "../validation/nextPosition";
import { revalidateDashboard } from "@/app/lib/utils/revalidateDashboard";
import { z } from "zod";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";
import otherSystemFieldErrors from "./otherSystemFieldErrors";
import fetchRulesSystem from "./fetchRulesSystem";

/**
 * Adds a scene to an adventure (SPEC-013 §5). `adventureId` is deliberately
 * not part of `sceneMeta` — the caller supplies it directly from the
 * adventure page the scene is created on, the same split `createAdventure`
 * uses for `campaignId`.
 */
export default async function createScene(
  formData: Omit<Scene, "position">
): Promise<MutationResult> {
  await requireDm();

  const schema = buildOrderedRowCreateSchema(sceneMeta).extend({
    adventureId: z.coerce.number().int().positive(),
  });
  const parsed = schema.safeParse(formData);
  if (!parsed.success) {
    return { ok: false, errors: toFieldErrors(parsed.error) };
  }

  // SPEC-030: the campaign's system decides which fields exist.
  const system = await fetchRulesSystem({
    adventureId: parsed.data.adventureId as number,
  });
  const systemErrors = otherSystemFieldErrors("scene", system, parsed.data);
  if (systemErrors) return { ok: false, errors: systemErrors };

  // Read from `parsed.data`, never the raw payload: its values are the
  // coerced ones (TD-122). The schema is built from a runtime field list, so
  // its output type is widened; this assertion narrows it back.
  const {
    adventureId,
    kind,
    title,
    description,
    xpAward,
    grantsHeroPoint,
    zoneId,
    milestone,
    battleAdjustments,
  } = parsed.data as Omit<Scene, "id" | "position">;

  try {
    const position = nextPosition(
      await prisma.scene.aggregate({
        where: { adventureId },
        _max: { position: true },
      })
    );
    await prisma.scene.create({
      data: {
        adventureId,
        position,
        kind,
        title,
        description,
        xpAward,
        grantsHeroPoint,
        zoneId,
        ...(system === "daggerheart" && {
          milestone: milestone ?? false,
          battleAdjustments: battleAdjustments ?? [],
        }),
      },
    });
  } catch (error) {
    throw toDatabaseError("creating scene", error);
  }

  revalidateDashboard("campaign");
  return { ok: true };
}
