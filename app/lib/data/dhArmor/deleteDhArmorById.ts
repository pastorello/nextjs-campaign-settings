import "server-only";

import deleteRecordImage from "@/app/lib/data/recordImages/deleteRecordImage";
import deletePinsOf from "@/app/lib/data/pins/deletePinsOf";
import PageType from "@/app/lib/definitions/types/PageType";
import prisma from "../../connections/prisma";
import toDatabaseError from "../../errors/toDatabaseError";
import NotFoundError from "../../errors/NotFoundError";

/**
 * Deletes a Daggerheart armor (SPEC-029 T3). Nothing references one yet
 * (characters are a later spec), so nothing can refuse it.
 */
export async function deleteDhArmorById(id: number): Promise<void> {
  let existing;
  try {
    existing = await prisma.dhArmor.findUnique({ where: { id } });
  } catch (error) {
    throw toDatabaseError("looking up armor for deletion", error);
  }

  if (!existing) {
    throw new NotFoundError("Armor", id);
  }

  try {
    // Its pins go in the same transaction (SPEC-040 §6): `pin` has no
    // foreign key to the record, so nothing else would remove them.
    await prisma.$transaction([
      prisma.dhArmor.delete({ where: { id } }),
      deletePinsOf(prisma, PageType.DhArmor, id),
    ]);
  } catch (error) {
    throw toDatabaseError("deleting armor", error);
  }

  // Its image goes with it (SPEC-020 §5.6), once the delete has committed.
  if (existing.imageId != null) await deleteRecordImage(existing.imageId);
}
