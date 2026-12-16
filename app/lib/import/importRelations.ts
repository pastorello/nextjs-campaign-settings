import PageType from "@/app/lib/definitions/types/PageType";
import FieldType from "@/app/lib/definitions/types/FieldType";
import type { OptionTableName } from "@/app/lib/definitions/interfaces/meta/PageMeta";
import type RecordLinkDomain from "@/app/lib/definitions/types/RecordLinkDomain";
import { fieldMeta } from "@/app/lib/config/pageMetaFields";
import exportFields from "@/app/lib/utils/export/exportFields";
import type { ExportDomain } from "@/app/lib/utils/export/exportManifest";

/**
 * The domain a table-backed field's ids point into (SPEC-033 §5 Import step
 * 4): what the id remap table is consulted for. A table no page field reads
 * is absent; the reveal campaigns never travel (§3). `importRelations.test.ts`
 * fails for a page field whose table is in neither list, so a new relation
 * cannot import silently pointing at the old ids.
 */
export const RELATION_TARGETS: Partial<Record<OptionTableName, ExportDomain>> =
  {
    faction: PageType.Faction,
    zone: "places",
    npc: PageType.Npc,
    deities: PageType.Deity,
    magicitems: PageType.MagicItem,
    treasure: PageType.Treasure,
    dhDomain: PageType.DhDomain,
    dhClass: PageType.DhClass,
    dhAdversary: PageType.DhAdversary,
    dhWeapon: PageType.DhWeapon,
    dhArmor: PageType.DhArmor,
    dhLoot: PageType.DhLoot,
  };

/** Tables an export leaves out, so an import has nothing to remap. */
export const UNEXPORTED_TABLES: ReadonlySet<OptionTableName> = new Set([
  "campaign",
  "dnd5eCampaign",
]);

/** A page's relation fields: key, target domain, one id or several. */
export function relationFields(pageType: PageType) {
  return exportFields(pageType).flatMap((key) => {
    const table = fieldMeta[key]?.optionTable;
    const target = table === undefined ? undefined : RELATION_TARGETS[table];
    return target === undefined
      ? []
      : [{ key, target, many: fieldMeta[key]?.fieldType === FieldType.array }];
  });
}

/**
 * The domain a record link names (ADR-0016's `data-record-domain`) in the
 * archive's terms: the link domains are camelCase plurals, the archive's
 * domains the route segments.
 */
export const LINK_DOMAIN_TARGETS: Record<RecordLinkDomain, ExportDomain> = {
  spells: PageType.Spell,
  magicItems: PageType.MagicItem,
  npc: PageType.Npc,
  deities: PageType.Deity,
  factions: PageType.Faction,
  places: "places",
  dhDomains: PageType.DhDomain,
  dhDomainCards: PageType.DhDomainCard,
  dhClasses: PageType.DhClass,
  dhSubclasses: PageType.DhSubclass,
  dhAncestries: PageType.DhAncestry,
  dhCommunities: PageType.DhCommunity,
  dhAdversaries: PageType.DhAdversary,
  dhEnvironments: PageType.DhEnvironment,
  dhWeapons: PageType.DhWeapon,
  dhArmor: PageType.DhArmor,
  dhLoot: PageType.DhLoot,
};
