"use server";

import toFieldErrors from "@/app/lib/data/validation/toFieldErrors";
import prisma from "@/app/lib/connections/prisma";
import requireDm from "@/app/lib/auth/requireDm";
import PageType from "@/app/lib/definitions/types/PageType";
import MutationResult from "@/app/lib/definitions/types/MutationResult";
import DhSubclass from "@/app/lib/definitions/interfaces/daggerheart/DhSubclass";
import { buildUpdateSchema } from "../validation/buildEntitySchema";
import dropAliasEqualToStoredName from "@/app/lib/data/validation/dropAliasEqualToStoredName";
import { revalidateDashboard } from "@/app/lib/utils/revalidateDashboard";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";

import toStoredSpellcastTrait from "./toStoredSpellcastTrait";

/** Updates a subclass's own fields; its features have their own actions. */
export default async function updateDhSubclass(
  formData: DhSubclass
): Promise<MutationResult> {
  await requireDm();

  const parsed = buildUpdateSchema(PageType.DhSubclass).safeParse(formData);
  if (!parsed.success) {
    return { ok: false, errors: toFieldErrors(parsed.error) };
  }

  // SPEC-041 §5.1: an update posting only the aliases is checked against
  // the stored name, which the schema could not see.
  const resolved = await dropAliasEqualToStoredName(
    parsed.data,
    "subclass",
    (id) =>
      prisma.dhSubclass
        .findUnique({ where: { id }, select: { name: true } })
        .then((row) => row?.name)
  );
  // Written from `parsed.data` (TD-122): only the declared keys the payload
  // carried, already coerced.
  const { id, spellcastTrait, ...data } = resolved as Partial<
    Omit<DhSubclass, "features" | "classId">
  > & { id: number; classId?: number };

  try {
    await prisma.dhSubclass.update({
      where: { id },
      data: {
        ...data,
        ...(spellcastTrait !== undefined && {
          spellcastTrait: toStoredSpellcastTrait(spellcastTrait),
        }),
      },
    });
  } catch (error) {
    throw toDatabaseError("updating subclass", error);
  }

  revalidateDashboard("admin/subclasses");
  return { ok: true };
}
