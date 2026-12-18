import "server-only";

import prisma from "@/app/lib/connections/prisma";
import PageType from "@/app/lib/definitions/types/PageType";
import type PinnableDomain from "@/app/lib/definitions/types/PinnableDomain";

/** The part of a pinned record every reader returns. */
export interface PinnedRecordName {
  id: number;
  name: string;
}

const select = { id: true, name: true } as const;
const byIds = (ids: number[]) => ({ where: { id: { in: ids } }, select });

/**
 * One reader per pinnable domain: the records among `ids` that still exist,
 * with their names (SPEC-040). The pinnable tables share no parent, so each
 * is its own Prisma delegate; a `Record` keyed by `PinnableDomain` makes a
 * domain added to the list without a reader a compile error.
 */
const readers: Record<
  PinnableDomain,
  (ids: number[]) => Promise<PinnedRecordName[]>
> = {
  [PageType.Spell]: (ids) => prisma.spells.findMany(byIds(ids)),
  [PageType.MagicItem]: (ids) => prisma.magicitems.findMany(byIds(ids)),
  [PageType.Npc]: (ids) => prisma.npc.findMany(byIds(ids)),
  [PageType.Deity]: (ids) => prisma.deities.findMany(byIds(ids)),
  [PageType.Faction]: (ids) => prisma.faction.findMany(byIds(ids)),
  [PageType.DhDomainCard]: (ids) => prisma.dhDomainCard.findMany(byIds(ids)),
  [PageType.DhWeapon]: (ids) => prisma.dhWeapon.findMany(byIds(ids)),
  [PageType.DhArmor]: (ids) => prisma.dhArmor.findMany(byIds(ids)),
  [PageType.DhLoot]: (ids) => prisma.dhLoot.findMany(byIds(ids)),
  [PageType.DhAdversary]: (ids) => prisma.dhAdversary.findMany(byIds(ids)),
  [PageType.DhEnvironment]: (ids) => prisma.dhEnvironment.findMany(byIds(ids)),
};

/** The records of one pinnable domain among `ids` that still exist. */
export default function readPinnedRecords(
  domain: PinnableDomain,
  ids: number[]
): Promise<PinnedRecordName[]> {
  return readers[domain](ids);
}
