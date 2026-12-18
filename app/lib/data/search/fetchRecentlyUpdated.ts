import "server-only";

import prisma from "@/app/lib/connections/prisma";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";
import type GameSystem from "@/app/lib/definitions/GameSystem";

import { isSearchDomainInSystem, type SearchDomain } from "./searchAllDomains";

/** How many records the overview lists (SPEC-038 §5.4). */
export const RECENTLY_UPDATED_COUNT = 5;

/** One record the DM touched lately. */
export interface RecentlyUpdatedItem {
  domain: SearchDomain;
  id: number;
  name: string;
  updatedAt: Date;
}

interface Row {
  id: number;
  name: string;
  updatedAt: Date;
}

const take = RECENTLY_UPDATED_COUNT;
const byRecent = { updatedAt: "desc" } as const;
const named = { id: true, name: true, updatedAt: true } as const;

/**
 * Each search domain's latest rows. Factions are absent: their table has no
 * `updatedAt`, and this list records nothing new (SPEC-038 §3).
 */
const READERS: Partial<Record<SearchDomain, () => Promise<Row[]>>> = {
  spells: () =>
    prisma.spells.findMany({ select: named, orderBy: byRecent, take }),
  magicItems: () =>
    prisma.magicitems.findMany({ select: named, orderBy: byRecent, take }),
  npc: () => prisma.npc.findMany({ select: named, orderBy: byRecent, take }),
  deities: () =>
    prisma.deities.findMany({ select: named, orderBy: byRecent, take }),
  places: async () =>
    (
      await prisma.zone.findMany({
        select: { id: true, title: true, updatedAt: true },
        orderBy: byRecent,
        take,
      })
    ).map(({ id, title, updatedAt }) => ({ id, name: title, updatedAt })),
  dhDomains: () =>
    prisma.dhDomain.findMany({ select: named, orderBy: byRecent, take }),
  dhDomainCards: () =>
    prisma.dhDomainCard.findMany({ select: named, orderBy: byRecent, take }),
  dhClasses: () =>
    prisma.dhClass.findMany({ select: named, orderBy: byRecent, take }),
  dhSubclasses: () =>
    prisma.dhSubclass.findMany({ select: named, orderBy: byRecent, take }),
  dhAncestries: () =>
    prisma.dhAncestry.findMany({ select: named, orderBy: byRecent, take }),
  dhCommunities: () =>
    prisma.dhCommunity.findMany({ select: named, orderBy: byRecent, take }),
  dhAdversaries: () =>
    prisma.dhAdversary.findMany({ select: named, orderBy: byRecent, take }),
  dhEnvironments: () =>
    prisma.dhEnvironment.findMany({ select: named, orderBy: byRecent, take }),
  dhWeapons: () =>
    prisma.dhWeapon.findMany({ select: named, orderBy: byRecent, take }),
  dhArmor: () =>
    prisma.dhArmor.findMany({ select: named, orderBy: byRecent, take }),
  dhLoot: () =>
    prisma.dhLoot.findMany({ select: named, orderBy: byRecent, take }),
};

/**
 * The overview's "Modificati di recente" (SPEC-038 T4): the five records of
 * the route system most recently updated, across the domains search covers
 * — the same hand-written opt-in list, so campaign material never appears
 * (AGENT_WORKFLOW). It reads the `updatedAt` the rows already carry; nothing
 * is logged.
 *
 * Not scoped to a player's campaign: the page calls it for a DM only, since
 * it can name records a player is not shown (§5 edge cases).
 */
export default async function fetchRecentlyUpdated(
  system: GameSystem
): Promise<RecentlyUpdatedItem[]> {
  try {
    const groups = await Promise.all(
      (Object.keys(READERS) as SearchDomain[])
        .filter((domain) => isSearchDomainInSystem(domain, system))
        .map(async (domain) =>
          (await READERS[domain]!()).map((row) => ({ domain, ...row }))
        )
    );
    return groups
      .flat()
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .slice(0, RECENTLY_UPDATED_COUNT);
  } catch (error) {
    throw toDatabaseError("reading the recently updated records", error);
  }
}
