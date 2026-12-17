"use server";

import toFieldErrors from "@/app/lib/data/validation/toFieldErrors";
import { revalidateDashboard } from "@/app/lib/utils/revalidateDashboard";
import prisma from "@/app/lib/connections/prisma";
import requireDm from "@/app/lib/auth/requireDm";

import Spell from "../../definitions/interfaces/spells/Spell";
import PageType from "@/app/lib/definitions/types/PageType";
import MutationResult from "@/app/lib/definitions/types/MutationResult";
import { buildUpdateSchema } from "../validation/buildEntitySchema";
import dropAliasEqualToStoredName from "@/app/lib/data/validation/dropAliasEqualToStoredName";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";

export default async function updateSpell(
  formData: Spell
): Promise<MutationResult> {
  await requireDm();

  const parsed = buildUpdateSchema(PageType.Spell).safeParse(formData);
  if (!parsed.success) {
    return { ok: false, errors: toFieldErrors(parsed.error) };
  }

  // SPEC-041 §5.1: an update posting only the aliases is checked against
  // the stored name, which the schema could not see.
  const resolved = await dropAliasEqualToStoredName(
    parsed.data,
    "spell",
    (id) =>
      prisma.spells
        .findUnique({ where: { id }, select: { name: true } })
        .then((row) => row?.name)
  );
  // Written from `parsed.data`, never the raw payload: it holds only the
  // declared keys the payload carried, already coerced (TD-122). The schema is
  // built from a runtime field list, so its output type is widened; this is
  // the one assertion that narrows it back.
  const { id, ...data } = resolved as Partial<Spell> & { id: number };

  try {
    await prisma.spells.update({
      where: { id },
      data,
    });
  } catch (error) {
    throw toDatabaseError("updating spell", error);
  }

  revalidateDashboard("spells");
  return { ok: true };
}
