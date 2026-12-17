import PageType from "@/app/lib/definitions/types/PageType";
import type PinnableDomain from "@/app/lib/definitions/types/PinnableDomain";
import type RecordLinkDomain from "@/app/lib/definitions/types/RecordLinkDomain";

/**
 * Each pinnable domain as a record-link domain (SPEC-019): the name its
 * message catalogue, its "Citato nelle sessioni" block and `recordHref` know
 * it by. The quick-reference panel labels a row with the catalogue's singular
 * (`<domain>.page.itemSingular`) and opens it in its list through
 * `recordHref` (SPEC-040 §5.2–§5.3). A `Record` keyed by `PinnableDomain`, so
 * a domain added to the pinnable list without one is a compile error.
 */
const PIN_RECORD_DOMAIN: Record<PinnableDomain, RecordLinkDomain> = {
  [PageType.Spell]: "spells",
  [PageType.MagicItem]: "magicItems",
  [PageType.Npc]: "npc",
  [PageType.Deity]: "deities",
  [PageType.Faction]: "factions",
  [PageType.DhDomainCard]: "dhDomainCards",
  [PageType.DhWeapon]: "dhWeapons",
  [PageType.DhArmor]: "dhArmor",
  [PageType.DhLoot]: "dhLoot",
  [PageType.DhAdversary]: "dhAdversaries",
  [PageType.DhEnvironment]: "dhEnvironments",
};

export default PIN_RECORD_DOMAIN;
