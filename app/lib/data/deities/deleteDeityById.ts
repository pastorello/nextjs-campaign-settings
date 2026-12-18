import "server-only";

import deleteRecordImage from "@/app/lib/data/recordImages/deleteRecordImage";
import deletePinsOf from "@/app/lib/data/pins/deletePinsOf";
import PageType from "@/app/lib/definitions/types/PageType";
import prisma from "../../connections/prisma";
import toDatabaseError from "../../errors/toDatabaseError";
import NotFoundError from "../../errors/NotFoundError";

/**
 * Deletes one record, or throws.
 *
 * It used to return a bare `boolean`, which made "no such row" and "the
 * database is unreachable" the same value — so the route handler mapped both
 * to HTTP 500 and the caller could not tell a typo in a URL from an outage
 * (TD-13).
 */
export async function deleteDeityById(id: number): Promise<void> {
  let existingItem;

  try {
    existingItem = await prisma.deities.findUnique({ where: { id } });
  } catch (error) {
    throw toDatabaseError("looking up deities for deletion", error);
  }

  if (!existingItem) {
    throw new NotFoundError("Divinità", id);
  }

  try {
    // Its pins go in the same transaction (SPEC-040 §6): `pin` has no
    // foreign key to the record, so nothing else would remove them.
    await prisma.$transaction([
      prisma.deities.delete({ where: { id } }),
      deletePinsOf(prisma, PageType.Deity, id),
    ]);
  } catch (error) {
    throw toDatabaseError("deleting deities", error);
  }

  // Its image goes with it (SPEC-020 §5.6), once the delete has committed.
  if (existingItem.imageId != null)
    await deleteRecordImage(existingItem.imageId);
}
