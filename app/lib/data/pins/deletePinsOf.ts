import type { Prisma } from "@/generated/prisma/client";

import type PinnableDomain from "@/app/lib/definitions/types/PinnableDomain";

/**
 * Removes every pin pointing at a record — every account's, in every
 * system — inside the transaction that deletes the record (SPEC-040 §6).
 * `pin` has no foreign key to the record, so this is what keeps the table
 * from collecting stale rows; each pinnable domain's delete calls it
 * (SPEC-040 T2).
 */
export default function deletePinsOf(
  tx: Prisma.TransactionClient,
  domain: PinnableDomain,
  recordId: number
): Prisma.PrismaPromise<Prisma.BatchPayload> {
  return tx.pin.deleteMany({ where: { domain, recordId } });
}
