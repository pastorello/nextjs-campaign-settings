import "server-only";

import prisma from "@/app/lib/connections/prisma";
import PageType from "@/app/lib/definitions/types/PageType";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";
import type { ExportDomain } from "@/app/lib/utils/export/exportManifest";

type Names = string[];
const byName = (names: Names) => ({
  where: { name: { in: names } },
  select: { name: true },
});
const byTitle = (names: Names) => ({
  where: { title: { in: names } },
  select: { title: true },
});

/**
 * Which of a set of names each domain already has, one query per domain.
 * Written out per table, like `fetchRecordLinkTargets`: the tables share no
 * Prisma type to be generic over, and a place's name is its `title`.
 */
const FIND_NAMES: Record<ExportDomain, (names: Names) => Promise<Names>> = {
  [PageType.Spell]: async (n) =>
    (await prisma.spells.findMany(byName(n))).map((r) => r.name),
  [PageType.MagicItem]: async (n) =>
    (await prisma.magicitems.findMany(byName(n))).map((r) => r.name),
  [PageType.Npc]: async (n) =>
    (await prisma.npc.findMany(byName(n))).map((r) => r.name),
  [PageType.Deity]: async (n) =>
    (await prisma.deities.findMany(byName(n))).map((r) => r.name),
  [PageType.Faction]: async (n) =>
    (await prisma.faction.findMany(byName(n))).map((r) => r.name),
  [PageType.Treasure]: async (n) =>
    (await prisma.treasure.findMany(byName(n))).map((r) => r.name),
  [PageType.DhDomain]: async (n) =>
    (await prisma.dhDomain.findMany(byName(n))).map((r) => r.name),
  [PageType.DhDomainCard]: async (n) =>
    (await prisma.dhDomainCard.findMany(byName(n))).map((r) => r.name),
  [PageType.DhClass]: async (n) =>
    (await prisma.dhClass.findMany(byName(n))).map((r) => r.name),
  [PageType.DhSubclass]: async (n) =>
    (await prisma.dhSubclass.findMany(byName(n))).map((r) => r.name),
  [PageType.DhAncestry]: async (n) =>
    (await prisma.dhAncestry.findMany(byName(n))).map((r) => r.name),
  [PageType.DhCommunity]: async (n) =>
    (await prisma.dhCommunity.findMany(byName(n))).map((r) => r.name),
  [PageType.DhAdversary]: async (n) =>
    (await prisma.dhAdversary.findMany(byName(n))).map((r) => r.name),
  [PageType.DhEnvironment]: async (n) =>
    (await prisma.dhEnvironment.findMany(byName(n))).map((r) => r.name),
  [PageType.DhWeapon]: async (n) =>
    (await prisma.dhWeapon.findMany(byName(n))).map((r) => r.name),
  [PageType.DhArmor]: async (n) =>
    (await prisma.dhArmor.findMany(byName(n))).map((r) => r.name),
  [PageType.DhLoot]: async (n) =>
    (await prisma.dhLoot.findMany(byName(n))).map((r) => r.name),
  places: async (n) =>
    (await prisma.zone.findMany(byTitle(n))).map((r) => r.title),
  landmarks: async (n) =>
    (await prisma.poi.findMany(byTitle(n))).map((r) => r.title),
};

/**
 * The names in an import that the database already has, per domain, each
 * once and sorted (SPEC-033 §5 Import step 1): the dry run's warning that
 * the import will add a second copy (§9, answer 8). Reads only; the caller
 * has checked the DM.
 */
export default async function fetchExistingNames(
  namesByDomain: Partial<Record<ExportDomain, Names>>
): Promise<Partial<Record<ExportDomain, Names>>> {
  const result: Partial<Record<ExportDomain, Names>> = {};
  for (const [domain, names] of Object.entries(namesByDomain) as [
    ExportDomain,
    Names,
  ][]) {
    if (names.length === 0) continue;
    let found: Names;
    try {
      found = await FIND_NAMES[domain]([...new Set(names)]);
    } catch (error) {
      throw toDatabaseError(`finding existing ${domain} names`, error);
    }
    if (found.length > 0) result[domain] = [...new Set(found)].sort();
  }
  return result;
}
