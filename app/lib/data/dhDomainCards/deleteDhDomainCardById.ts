import "server-only";

import deletePinsOf from "@/app/lib/data/pins/deletePinsOf";
import PageType from "@/app/lib/definitions/types/PageType";
import prisma from "../../connections/prisma";
import toDatabaseError from "../../errors/toDatabaseError";
import NotFoundError from "../../errors/NotFoundError";

/**
 * Deletes one Daggerheart domain card, or throws. Nothing references a card
 * (characters are a later spec, SPEC-021 §3), so there is no check first.
 */
export async function deleteDhDomainCardById(id: number): Promise<void> {
  let existingCard;
  try {
    existingCard = await prisma.dhDomainCard.findUnique({ where: { id } });
  } catch (error) {
    throw toDatabaseError("looking up domain card for deletion", error);
  }

  if (!existingCard) {
    throw new NotFoundError("Domain card", id);
  }

  try {
    // Its pins go in the same transaction (SPEC-040 §6): `pin` has no
    // foreign key to the record, so nothing else would remove them.
    await prisma.$transaction([
      prisma.dhDomainCard.delete({ where: { id } }),
      deletePinsOf(prisma, PageType.DhDomainCard, id),
    ]);
  } catch (error) {
    throw toDatabaseError("deleting domain card", error);
  }
}
