"use server";

import toFieldErrors from "@/app/lib/data/validation/toFieldErrors";
import prisma from "@/app/lib/connections/prisma";
import requireDm from "@/app/lib/auth/requireDm";
import MutationResult from "@/app/lib/definitions/types/MutationResult";
import SceneCreature from "@/app/lib/definitions/interfaces/campaign/SceneCreature";
import sceneCreatureMeta from "@/app/lib/config/campaigns/sceneCreatureMeta";
import { buildOrderedRowCreateSchema } from "../validation/buildBespokeEntitySchema";
import nextPosition from "../validation/nextPosition";
import { revalidateDashboard } from "@/app/lib/utils/revalidateDashboard";
import { z } from "zod";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";
import otherSystemFieldErrors from "./otherSystemFieldErrors";
import fetchRulesSystem from "./fetchRulesSystem";
import { blankToNull } from "@/app/lib/data/validation/featurePairErrors";

/**
 * Adds a creature to a scene (SPEC-013 §5). `sceneId` is deliberately not
 * part of `sceneCreatureMeta` — the caller supplies it directly from the
 * scene it is created on, the same split `createScene` uses for
 * `adventureId`.
 */
export default async function createSceneCreature(
  formData: Omit<SceneCreature, "position">
): Promise<MutationResult> {
  await requireDm();

  const schema = buildOrderedRowCreateSchema(sceneCreatureMeta).extend({
    sceneId: z.coerce.number().int().positive(),
  });
  const parsed = schema.safeParse(formData);
  if (!parsed.success) {
    return { ok: false, errors: toFieldErrors(parsed.error) };
  }

  // SPEC-030: the campaign's system decides which fields exist.
  const system = await fetchRulesSystem({
    sceneId: parsed.data.sceneId as number,
  });
  const systemErrors = otherSystemFieldErrors(
    "sceneCreature",
    system,
    parsed.data
  );
  if (systemErrors) return { ok: false, errors: systemErrors };

  // Read from `parsed.data`, never the raw payload: its values are the
  // coerced ones (TD-122). The schema is built from a runtime field list, so
  // its output type is widened; this assertion narrows it back.
  const {
    sceneId,
    name,
    level,
    xpEach,
    quantity,
    note,
    npcId,
    dhAdversaryId,
    statsUrl,
    challengeRating,
  } = parsed.data as Omit<SceneCreature, "id" | "position">;

  try {
    const position = nextPosition(
      await prisma.sceneCreature.aggregate({
        where: { sceneId },
        _max: { position: true },
      })
    );
    await prisma.sceneCreature.create({
      data: {
        sceneId,
        position,
        name,
        level,
        xpEach,
        quantity,
        note,
        npcId,
        statsUrl: blankToNull(statsUrl) ?? null,
        challengeRating: blankToNull(challengeRating) ?? null,
        ...(system === "daggerheart" && {
          dhAdversaryId: dhAdversaryId ?? null,
        }),
      },
    });
  } catch (error) {
    throw toDatabaseError("creating scene creature", error);
  }

  revalidateDashboard("campaign");
  return { ok: true };
}
