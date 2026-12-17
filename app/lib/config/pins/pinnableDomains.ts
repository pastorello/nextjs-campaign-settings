import isPageInSystem from "@/app/lib/config/isPageInSystem";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import PageType from "@/app/lib/definitions/types/PageType";
import type PinnableDomain from "@/app/lib/definitions/types/PinnableDomain";
import type { SearchDomain } from "@/app/lib/data/search/searchAllDomains";

/** At most this many pins per DM account per game system (SPEC-040 §5.4). */
export const PIN_CAP = 30;

/**
 * Whether a domain may be pinned in a system's list: the page must exist
 * under that system (ADR-0013 rule 4). NPCs, deities and factions are shared
 * by every system; spells and magic items are 5e's; the Daggerheart
 * catalogues and stat blocks are Daggerheart's.
 */
export function isPinnableIn(
  domain: PinnableDomain,
  system: GameSystem
): boolean {
  return isPageInSystem(domain, system);
}

/** The key a pinned record is known by in `fetchPinnedKeys`' list. */
export function pinKey(domain: PinnableDomain, recordId: number): string {
  return `${domain}:${recordId}`;
}

/**
 * The pinnable domain each search group's records belong to (SPEC-040
 * §5.2.3): a search result carries the pin toggle when its group is here.
 * Search names its groups apart from the list pages' `PageType`, hence the
 * map; the groups left out (places, Daggerheart domains, classes,
 * subclasses, ancestries, communities) cannot be pinned (§5.1).
 */
export const PIN_DOMAIN_OF_SEARCH: Partial<
  Record<SearchDomain, PinnableDomain>
> = {
  spells: PageType.Spell,
  magicItems: PageType.MagicItem,
  npc: PageType.Npc,
  deities: PageType.Deity,
  factions: PageType.Faction,
  dhDomainCards: PageType.DhDomainCard,
  dhAdversaries: PageType.DhAdversary,
  dhEnvironments: PageType.DhEnvironment,
  dhWeapons: PageType.DhWeapon,
  dhArmor: PageType.DhArmor,
  dhLoot: PageType.DhLoot,
};
