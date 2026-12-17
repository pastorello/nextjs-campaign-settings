"use server";

import { z } from "zod";

import prisma from "@/app/lib/connections/prisma";
import requireDm from "@/app/lib/auth/requireDm";
import { GAME_SYSTEMS } from "@/app/lib/definitions/GameSystem";
import toFieldErrors from "@/app/lib/data/validation/toFieldErrors";
import validateAndReorder from "@/app/lib/data/campaigns/validateAndReorder";
import { revalidateDashboard } from "@/app/lib/utils/revalidateDashboard";
import type MutationResult from "@/app/lib/definitions/types/MutationResult";
import fetchLivePins from "./fetchLivePins";

const reorderSchema = z.object({
  system: z.enum(GAME_SYSTEMS),
  orderedIds: z.array(z.uuid()).min(1),
});

/**
 * Rewrites the signed-in DM's pin order for one system (SPEC-040 §5.2.4):
 * `orderedIds` are pin ids, and must be exactly the list the panel shows —
 * the pins whose record still exists. A foreign pin (another account's,
 * another system's) or a duplicate is refused through `validateAndReorder`
 * (TD-125), the same shape every reorder action uses. A stale pin whose
 * record is gone keeps its old position; it is never read, so a tie with
 * it orders nothing anyone sees.
 */
export default async function reorderPins(
  system: string,
  orderedIds: string[]
): Promise<MutationResult> {
  const session = await requireDm();

  const parsed = reorderSchema.safeParse({ system, orderedIds });
  if (!parsed.success) {
    return { ok: false, errors: toFieldErrors(parsed.error) };
  }

  let live: Awaited<ReturnType<typeof fetchLivePins>> = [];
  const result = await validateAndReorder({
    findExistingIds: async () => {
      live = await fetchLivePins(session.user.id, parsed.data.system);
      return live.map((pin) => pin.id);
    },
    buildPositionUpdate: (id, position) =>
      prisma.pin.update({ where: { id }, data: { position } }),
    orderedIds: parsed.data.orderedIds,
    mismatchMessage: "pinOrderMismatch",
  });

  if (result.ok) {
    for (const domain of new Set(live.map((pin) => pin.domain))) {
      revalidateDashboard(domain);
    }
  }
  return result;
}
