"use server";

import toFieldErrors from "@/app/lib/data/validation/toFieldErrors";
import prisma from "@/app/lib/connections/prisma";
import requireDm from "@/app/lib/auth/requireDm";
import PageType from "@/app/lib/definitions/types/PageType";
import MutationResult from "@/app/lib/definitions/types/MutationResult";
import DhClass from "@/app/lib/definitions/interfaces/daggerheart/DhClass";
import { buildUpdateSchema } from "../validation/buildEntitySchema";
import dropAliasEqualToStoredName from "@/app/lib/data/validation/dropAliasEqualToStoredName";
import { revalidateDashboard } from "@/app/lib/utils/revalidateDashboard";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";

import distinctDomainsError from "./distinctDomainsError";

/**
 * Updates a class's own fields. Its features are edited inline, by their
 * own actions (ADR-0011), never through this one.
 */
export default async function updateDhClass(
  formData: DhClass
): Promise<MutationResult> {
  await requireDm();

  const parsed = buildUpdateSchema(PageType.DhClass).safeParse(formData);
  if (!parsed.success) {
    return { ok: false, errors: toFieldErrors(parsed.error) };
  }

  // SPEC-041 §5.1: an update posting only the aliases is checked against
  // the stored name, which the schema could not see.
  const resolved = await dropAliasEqualToStoredName(
    parsed.data,
    "class",
    (id) =>
      prisma.dhClass
        .findUnique({ where: { id }, select: { name: true } })
        .then((row) => row?.name)
  );
  // Written from `parsed.data`, never the raw payload (TD-122): only the
  // declared keys the payload carried, already coerced. The domain
  // validators refuse `null`, so a domain present here is a number.
  const { id, ...data } = resolved as Partial<
    Omit<DhClass, "features" | "domainAId" | "domainBId">
  > & { id: number; domainAId?: number; domainBId?: number };

  try {
    // An update carries only what changed, so a change to one domain is
    // compared with the other as stored.
    if (data.domainAId !== undefined || data.domainBId !== undefined) {
      const stored = await prisma.dhClass.findUnique({
        where: { id },
        select: { domainAId: true, domainBId: true },
      });
      const domainErrors = distinctDomainsError(
        data.domainAId ?? stored?.domainAId,
        data.domainBId ?? stored?.domainBId
      );
      if (domainErrors) return { ok: false, errors: domainErrors };
    }

    await prisma.dhClass.update({ where: { id }, data });
  } catch (error) {
    throw toDatabaseError("updating class", error);
  }

  revalidateDashboard("admin/classes");
  return { ok: true };
}
