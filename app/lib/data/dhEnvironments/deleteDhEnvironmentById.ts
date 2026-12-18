import "server-only";

import deleteRecordImage from "@/app/lib/data/recordImages/deleteRecordImage";
import deletePinsOf from "@/app/lib/data/pins/deletePinsOf";
import PageType from "@/app/lib/definitions/types/PageType";
import prisma from "../../connections/prisma";
import toDatabaseError from "../../errors/toDatabaseError";
import NotFoundError from "../../errors/NotFoundError";

/**
 * Deletes a Daggerheart environment (SPEC-028 T3) and, by the schema's
 * cascades, its features and its adversary links; the adversaries and the
 * places stay. Nothing references an environment yet, so nothing refuses.
 */
export async function deleteDhEnvironmentById(id: number): Promise<void> {
  let existing;
  try {
    existing = await prisma.dhEnvironment.findUnique({ where: { id } });
  } catch (error) {
    throw toDatabaseError("looking up environment for deletion", error);
  }

  if (!existing) {
    throw new NotFoundError("Environment", id);
  }

  try {
    // Its pins go in the same transaction (SPEC-040 §6): `pin` has no
    // foreign key to the record, so nothing else would remove them.
    await prisma.$transaction([
      prisma.dhEnvironment.delete({ where: { id } }),
      deletePinsOf(prisma, PageType.DhEnvironment, id),
    ]);
  } catch (error) {
    throw toDatabaseError("deleting environment", error);
  }

  // Its image goes with it (SPEC-020 §5.6), once the delete has committed.
  if (existing.imageId != null) await deleteRecordImage(existing.imageId);
}
