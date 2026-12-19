import type { SearchDomain } from "@/app/lib/data/search/searchAllDomains";

/** The message namespaces a group heading is read from. */
export type HeadingNamespace =
  "common.cards" | "common.nav" | "search.page.groups";

export interface SearchDomainEntry {
  domain: SearchDomain;
  headingNamespace: HeadingNamespace;
  headingKey: string;
}

const DAGGERHEART_DOMAINS = [
  "dhDomains",
  "dhDomainCards",
  "dhClasses",
  "dhSubclasses",
  "dhAncestries",
  "dhCommunities",
  "dhAdversaries",
  "dhEnvironments",
  "dhWeapons",
  "dhArmor",
  "dhLoot",
] as const;

/**
 * One entry per domain, in the spec's fixed render order (SPEC-011 §5.3):
 * Spells, Magic Items, NPCs, Deities, Factions, Places, then the Daggerheart
 * catalogues (SPEC-021 T7), which are searched under `daggerheart` alone, so
 * under `dnd5e` their groups are always empty and hidden.
 */
export const SEARCH_DOMAIN_ORDER: SearchDomainEntry[] = [
  { domain: "spells", headingNamespace: "common.cards", headingKey: "spells" },
  {
    domain: "magicItems",
    headingNamespace: "common.cards",
    headingKey: "magicItems",
  },
  { domain: "npc", headingNamespace: "common.cards", headingKey: "npc" },
  {
    domain: "deities",
    headingNamespace: "common.cards",
    headingKey: "deities",
  },
  {
    domain: "factions",
    headingNamespace: "common.nav",
    headingKey: "factions",
  },
  // No list page to cap against (§5.4): the cap and its UI still apply
  // uniformly rather than special-casing this one group.
  {
    domain: "places",
    headingNamespace: "search.page.groups",
    headingKey: "places",
  },
  ...DAGGERHEART_DOMAINS.map((domain) => ({
    domain,
    headingNamespace: "common.cards" as const,
    headingKey: domain,
  })),
];
