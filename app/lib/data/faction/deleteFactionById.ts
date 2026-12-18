import "server-only";

import deleteRecordImage from "@/app/lib/data/recordImages/deleteRecordImage";
import deletePinsOf from "@/app/lib/data/pins/deletePinsOf";
import PageType from "@/app/lib/definitions/types/PageType";
import prisma from "../../connections/prisma";
import toDatabaseError from "../../errors/toDatabaseError";
import NotFoundError from "../../errors/NotFoundError";
import ConflictError from "../../errors/ConflictError";

/**
 * Deletes one faction, or throws.
 *
 * The referencing-NPC check runs before the delete, rather than letting
 * Postgres's `onDelete: Restrict` raise `P2003`: the FK error carries no
 * names, and SPEC-006 §5 requires the refusal to name the blocking NPCs
 * rather than surface a database error.
 */
export async function deleteFactionById(id: number): Promise<void> {
  let existingFaction;

  try {
    existingFaction = await prisma.faction.findUnique({ where: { id } });
  } catch (error) {
    throw toDatabaseError("looking up faction for deletion", error);
  }

  if (!existingFaction) {
    throw new NotFoundError("Fazione", id);
  }

  let referencingNpcs;
  try {
    referencingNpcs = await prisma.npc.findMany({
      where: { faction: id },
      select: { name: true },
    });
  } catch (error) {
    throw toDatabaseError("checking faction references before deletion", error);
  }

  if (referencingNpcs.length > 0) {
    throw new ConflictError(
      `Impossibile eliminare "${existingFaction.name}": ${referencingNpcs
        .map((npc) => npc.name)
        .join(", ")} appartengono ancora a questa fazione`
    );
  }

  try {
    // Its pins go in the same transaction (SPEC-040 §6): `pin` has no
    // foreign key to the record, so nothing else would remove them.
    await prisma.$transaction([
      prisma.faction.delete({ where: { id } }),
      deletePinsOf(prisma, PageType.Faction, id),
    ]);
  } catch (error) {
    throw toDatabaseError("deleting faction", error);
  }

  // Its image goes with it (SPEC-020 §5.6), once the delete has committed.
  if (existingFaction.imageId != null)
    await deleteRecordImage(existingFaction.imageId);
}
