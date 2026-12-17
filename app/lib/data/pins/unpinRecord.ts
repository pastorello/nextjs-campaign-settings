"use server";

import prisma from "@/app/lib/connections/prisma";
import requireDm from "@/app/lib/auth/requireDm";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";
import toFieldErrors from "@/app/lib/data/validation/toFieldErrors";
import { revalidateDashboard } from "@/app/lib/utils/revalidateDashboard";
import type MutationResult from "@/app/lib/definitions/types/MutationResult";
import pinTargetSchema from "./pinTargetSchema";

/**
 * Removes a record from the signed-in DM's quick-reference list for one
 * system (SPEC-040 §5.2), and closes the gap it leaves so the others keep
 * their order and positions stay contiguous. One transaction. Idempotent:
 * unpinning a record that is not pinned succeeds and changes nothing.
 */
export default async function unpinRecord(
  system: string,
  domain: string,
  recordId: number
): Promise<MutationResult> {
  const session = await requireDm();

  const parsed = pinTargetSchema.safeParse({ system, domain, recordId });
  if (!parsed.success) {
    return { ok: false, errors: toFieldErrors(parsed.error) };
  }
  const target = parsed.data;
  const userId = session.user.id;

  try {
    await prisma.$transaction(async (tx) => {
      const pin = await tx.pin.findUnique({
        where: { userId_system_domain_recordId: { userId, ...target } },
        select: { id: true, position: true },
      });
      if (!pin) return;
      await tx.pin.delete({ where: { id: pin.id } });
      await tx.pin.updateMany({
        where: {
          userId,
          system: target.system,
          position: { gt: pin.position },
        },
        data: { position: { decrement: 1 } },
      });
    });
  } catch (error) {
    throw toDatabaseError("unpinning a record", error);
  }

  revalidateDashboard(target.domain);
  return { ok: true };
}
