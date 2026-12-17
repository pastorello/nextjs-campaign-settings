"use server";

import prisma from "@/app/lib/connections/prisma";
import requireDm from "@/app/lib/auth/requireDm";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";
import isUniqueViolation from "@/app/lib/errors/isUniqueViolation";
import fieldError from "@/app/lib/data/validation/fieldError";
import toFieldErrors from "@/app/lib/data/validation/toFieldErrors";
import { revalidateDashboard } from "@/app/lib/utils/revalidateDashboard";
import { PIN_CAP, isPinnableIn } from "@/app/lib/config/pins/pinnableDomains";
import type MutationResult from "@/app/lib/definitions/types/MutationResult";
import fetchLivePins from "./fetchLivePins";
import pinTargetSchema from "./pinTargetSchema";
import readPinnedRecords from "./readPinnedRecords";

/**
 * Pins a record to the signed-in DM's quick-reference list for one system
 * (SPEC-040 §5.2). The new pin goes to the bottom. Idempotent: pinning a
 * record already pinned — in another tab, say — succeeds and changes
 * nothing. Refuses a domain outside the pinnable list or outside the
 * system, a record that does not exist, and a 31st pin (§5.4), each on its
 * own field.
 */
export default async function pinRecord(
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
  if (!isPinnableIn(target.domain, target.system)) {
    return { ok: false, errors: { domain: [fieldError("pinWrongSystem")] } };
  }

  const userId = session.user.id;
  const live = await fetchLivePins(userId, target.system);
  if (
    live.some(
      (pin) => pin.domain === target.domain && pin.recordId === target.recordId
    )
  ) {
    return { ok: true };
  }

  let found;
  try {
    found = await readPinnedRecords(target.domain, [target.recordId]);
  } catch (error) {
    throw toDatabaseError("looking up the record to pin", error);
  }
  if (found.length === 0) {
    return {
      ok: false,
      errors: { recordId: [fieldError("pinRecordNotFound")] },
    };
  }
  if (live.length >= PIN_CAP) {
    return {
      ok: false,
      errors: { recordId: [fieldError("pinCapReached", { cap: PIN_CAP })] },
    };
  }

  try {
    const { _max } = await prisma.pin.aggregate({
      where: { userId, system: target.system },
      _max: { position: true },
    });
    await prisma.pin.create({
      data: { userId, ...target, position: (_max.position ?? 0) + 1 },
    });
  } catch (error) {
    // The same record pinned concurrently: the other request won, and the
    // result is the one this request wanted.
    if (!isUniqueViolation(error)) {
      throw toDatabaseError("pinning a record", error);
    }
  }

  revalidateDashboard(target.domain);
  return { ok: true };
}
