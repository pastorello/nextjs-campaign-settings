import ListColumn from "../definitions/interfaces/lists/ListColumn";
import MagicItemMetaField from "../definitions/enums/magicitem/MagicItemMetaField";
import TreasureMetaField from "../definitions/enums/treasure/TreasureMetaField";
import DhDomainMetaField from "../definitions/enums/daggerheart/DhDomainMetaField";
import DhDomainCardMetaField from "../definitions/enums/daggerheart/DhDomainCardMetaField";
import DeityMetaField from "../definitions/enums/deities/DeityMetaField";
import NpcMetaField from "../definitions/enums/npc/NpcMetaField";
import SpellMetaField from "../definitions/enums/spells/SpellMetaField";
import DhClassMetaField from "../definitions/enums/daggerheart/DhClassMetaField";
import DhSubclassMetaField from "../definitions/enums/daggerheart/DhSubclassMetaField";
import DhAncestryMetaField from "../definitions/enums/daggerheart/DhAncestryMetaField";
import DhCommunityMetaField from "../definitions/enums/daggerheart/DhCommunityMetaField";
import DhAdversaryMetaField from "../definitions/enums/daggerheart/DhAdversaryMetaField";
import DhEnvironmentMetaField from "../definitions/enums/daggerheart/DhEnvironmentMetaField";
import DhWeaponMetaField from "../definitions/enums/daggerheart/DhWeaponMetaField";
import DhArmorMetaField from "../definitions/enums/daggerheart/DhArmorMetaField";
import DhLootMetaField from "../definitions/enums/daggerheart/DhLootMetaField";
import PageType from "../definitions/types/PageType";

/**
 * What each domain's admin list shows, declared once (TD-09).
 *
 * These four lists used to be four components of ~110 lines each, identical
 * apart from the rows below. They diverged exactly as you would expect: the
 * deities list was rendering `luogo` through `tipoPatrono`'s metadata under a
 * "Residenza" header, was missing its "Azioni" header entirely, and told the
 * user "Nessun PNG trovato" — three defects that no compiler or test could see,
 * because there was nothing to compare each file against. Fixed separately in
 * PR #30; this table is what stops them recurring.
 *
 * The order of `columns` is the order on screen. `nome` is always first and is
 * rendered specially by `EntityList`, so it is not listed here.
 */
interface ListConfig {
  /** Columns after `nome`, in display order. */
  columns: ListColumn[];

  /** Shown when a filter matches nothing, as a message key. */
  emptyMessageKey: string;

  /**
   * The domain's `page` message namespace, which holds its empty state
   * (`emptyTitle`, `emptyDescription`, `createFirst`; SPEC-037 §5.6).
   */
  pageMessagesKey: string;

  /** Title of the edit dialog opened from a row, as a message key. */
  editModalTitleKey: string;

  /** Which form `ModalButton` renders — see its `modalContent` switch. */
  modalContent: string;

  /** Rendered under the name in the first cell. */
  subtitleField?: ListColumn["subtitleField"];
}

const listConfig: Record<PageType, ListConfig> = {
  [PageType.Spell]: {
    columns: [
      { fieldKey: SpellMetaField.level, labelKey: "spells.fields.level.label" },
      {
        fieldKey: SpellMetaField.classes,
        labelKey: "spells.fields.classes.label",
      },
    ],
    emptyMessageKey: "spells.page.emptyMessage",
    pageMessagesKey: "spells.page",
    editModalTitleKey: "spells.form.editTitle",
    modalContent: "spellform",
  },

  [PageType.Npc]: {
    columns: [
      {
        fieldKey: NpcMetaField.alignment,
        labelKey: "npc.fields.alignment.label",
      },
      {
        fieldKey: NpcMetaField.alignmentDomain,
        labelKey: "npc.fields.alignmentDomain.label",
      },
      {
        fieldKey: NpcMetaField.faction,
        labelKey: "npc.fields.faction.label",
        // Table-backed (SPEC-006 T7): the header filter's rows come from
        // `EntityList`'s option bundle, not `PageMeta.options` (TD-78).
      },
      {
        fieldKey: "location",
        labelKey: "common.table.location",
        isFiltrable: false,
      },
      // SPEC-022 T6: the campaigns that see the record.
      {
        fieldKey: "revealedTo",
        labelKey: "common.fields.revealedTo.label",
        // A relation, not a column: Prisma cannot order by it, and getQuery's
        // array filter (`hasSome`) is for scalar lists.
        sortable: false,
        isFiltrable: false,
      },
    ],
    emptyMessageKey: "npc.page.emptyMessage",
    pageMessagesKey: "npc.page",
    editModalTitleKey: "npc.form.editTitle",
    modalContent: "npcform",
    subtitleField: NpcMetaField.title,
  },

  [PageType.Deity]: {
    columns: [
      {
        fieldKey: DeityMetaField.alignment,
        labelKey: "npc.fields.alignment.label",
      },
      {
        fieldKey: DeityMetaField.alignmentDomain,
        labelKey: "npc.fields.alignmentDomain.label",
      },
      {
        fieldKey: DeityMetaField.deityRank,
        labelKey: "deities.fields.deityRank.label",
      },
      {
        fieldKey: DeityMetaField.deityType,
        labelKey: "deities.fields.deityType.label",
      },
      {
        fieldKey: "location",
        labelKey: "common.table.location",
        isFiltrable: false,
      },
      // SPEC-022 T6: the campaigns that see the record.
      {
        fieldKey: "revealedTo",
        labelKey: "common.fields.revealedTo.label",
        // A relation, not a column: Prisma cannot order by it, and getQuery's
        // array filter (`hasSome`) is for scalar lists.
        sortable: false,
        isFiltrable: false,
      },
    ],
    emptyMessageKey: "deities.page.emptyMessage",
    pageMessagesKey: "deities.page",
    editModalTitleKey: "deities.form.editTitle",
    modalContent: "deityform",
  },

  [PageType.MagicItem]: {
    columns: [
      {
        fieldKey: MagicItemMetaField.rarity,
        labelKey: "magicItems.fields.rarity.label",
      },
      {
        fieldKey: MagicItemMetaField.type,
        labelKey: "magicItems.fields.type.label",
      },
      // Two values, so ordering by it groups rather than sorts.
      {
        fieldKey: MagicItemMetaField.attuned,
        labelKey: "magicItems.fields.attuned.shortLabel",
        sortable: false,
      },
      {
        fieldKey: MagicItemMetaField.consumable,
        labelKey: "magicItems.fields.consumable.shortLabel",
        sortable: false,
      },
      // SPEC-022 T6: the campaigns that see the record.
      {
        fieldKey: "revealedToDnd5e",
        labelKey: "common.fields.revealedTo.label",
        // A relation, not a column: Prisma cannot order by it, and getQuery's
        // array filter (`hasSome`) is for scalar lists.
        sortable: false,
        isFiltrable: false,
      },
    ],
    emptyMessageKey: "magicItems.page.emptyMessage",
    pageMessagesKey: "magicItems.page",
    editModalTitleKey: "magicItems.form.editTitle",
    modalContent: "magicitemform",
  },

  [PageType.Faction]: {
    columns: [
      {
        fieldKey: "description",
        labelKey: "common.fields.description.label",
        // Free text, not a closed vocabulary — SortableHeader's built-in
        // filter select needs `PageMeta.options`, which this field has none
        // of.
        isFiltrable: false,
      },
      // SPEC-022 T6: the campaigns that see the record.
      {
        fieldKey: "revealedTo",
        labelKey: "common.fields.revealedTo.label",
        // A relation, not a column: Prisma cannot order by it, and getQuery's
        // array filter (`hasSome`) is for scalar lists.
        sortable: false,
        isFiltrable: false,
      },
    ],
    emptyMessageKey: "factions.page.emptyMessage",
    pageMessagesKey: "factions.page",
    editModalTitleKey: "factions.form.editTitle",
    modalContent: "factionform",
  },

  [PageType.Treasure]: {
    columns: [
      {
        fieldKey: TreasureMetaField.category,
        labelKey: "treasure.fields.category.label",
      },
      {
        fieldKey: TreasureMetaField.value,
        labelKey: "treasure.fields.value.label",
        // Free-form silver amount, not a closed vocabulary — SortableHeader's
        // built-in filter select needs `PageMeta.options`, which this field
        // has none of (same reasoning as factions' `description` column).
        isFiltrable: false,
      },
    ],
    emptyMessageKey: "treasure.page.emptyMessage",
    pageMessagesKey: "treasure.page",
    editModalTitleKey: "treasure.form.editTitle",
    modalContent: "treasureform",
  },

  [PageType.DhDomain]: {
    columns: [
      {
        fieldKey: DhDomainMetaField.colour,
        labelKey: "dhDomains.fields.colour.label",
      },
      {
        fieldKey: DhDomainMetaField.origin,
        labelKey: "daggerheart.fields.origin.label",
      },
    ],
    emptyMessageKey: "dhDomains.page.emptyMessage",
    pageMessagesKey: "dhDomains.page",
    editModalTitleKey: "dhDomains.form.editTitle",
    modalContent: "dhdomainform",
  },

  // The four header filters SPEC-021 §5 asks for: domain, level, type,
  // origin. The domain's rows come from `EntityList`'s option bundle.
  [PageType.DhDomainCard]: {
    columns: [
      {
        fieldKey: DhDomainCardMetaField.domainId,
        labelKey: "dhDomainCards.fields.domainId.label",
      },
      {
        fieldKey: DhDomainCardMetaField.cardLevel,
        labelKey: "dhDomainCards.fields.cardLevel.label",
      },
      {
        fieldKey: DhDomainCardMetaField.cardType,
        labelKey: "dhDomainCards.fields.cardType.label",
      },
      {
        fieldKey: DhDomainCardMetaField.recallCost,
        labelKey: "dhDomainCards.fields.recallCost.label",
        // Free-form number, not a closed vocabulary.
        isFiltrable: false,
      },
      {
        fieldKey: DhDomainCardMetaField.origin,
        labelKey: "daggerheart.fields.origin.label",
      },
    ],
    emptyMessageKey: "dhDomainCards.page.emptyMessage",
    pageMessagesKey: "dhDomainCards.page",
    editModalTitleKey: "dhDomainCards.form.editTitle",
    modalContent: "dhdomaincardform",
  },

  [PageType.DhClass]: {
    columns: [
      {
        fieldKey: DhClassMetaField.domainAId,
        labelKey: "dhClasses.fields.domainAId.label",
      },
      {
        fieldKey: DhClassMetaField.domainBId,
        labelKey: "dhClasses.fields.domainBId.label",
      },
      // Plain numbers: no options for SortableHeader's filter select.
      {
        fieldKey: DhClassMetaField.startingEvasion,
        labelKey: "dhClasses.fields.startingEvasion.label",
        isFiltrable: false,
      },
      {
        fieldKey: DhClassMetaField.startingHp,
        labelKey: "dhClasses.fields.startingHp.label",
        isFiltrable: false,
      },
      {
        fieldKey: DhClassMetaField.origin,
        labelKey: "daggerheart.fields.origin.label",
      },
    ],
    emptyMessageKey: "dhClasses.page.emptyMessage",
    pageMessagesKey: "dhClasses.page",
    editModalTitleKey: "dhClasses.form.editTitle",
    modalContent: "dhclassform",
  },

  [PageType.DhSubclass]: {
    columns: [
      {
        fieldKey: DhSubclassMetaField.classId,
        labelKey: "dhSubclasses.fields.classId.label",
      },
      // Not filtrable: "none" is stored as `null` (see `queryFields`).
      {
        fieldKey: DhSubclassMetaField.spellcastTrait,
        labelKey: "dhSubclasses.fields.spellcastTrait.label",
        isFiltrable: false,
      },
      {
        fieldKey: DhSubclassMetaField.origin,
        labelKey: "daggerheart.fields.origin.label",
      },
    ],
    emptyMessageKey: "dhSubclasses.page.emptyMessage",
    pageMessagesKey: "dhSubclasses.page",
    editModalTitleKey: "dhSubclasses.form.editTitle",
    modalContent: "dhsubclassform",
  },

  // SPEC-027 T2. The features are long text, read on the card view.
  [PageType.DhAncestry]: {
    columns: [
      {
        fieldKey: DhAncestryMetaField.featureAName,
        labelKey: "dhAncestries.fields.featureAName.label",
        isFiltrable: false,
      },
      {
        fieldKey: DhAncestryMetaField.featureBName,
        labelKey: "dhAncestries.fields.featureBName.label",
        isFiltrable: false,
      },
      {
        fieldKey: DhAncestryMetaField.origin,
        labelKey: "daggerheart.fields.origin.label",
      },
    ],
    emptyMessageKey: "dhAncestries.page.emptyMessage",
    pageMessagesKey: "dhAncestries.page",
    editModalTitleKey: "dhAncestries.form.editTitle",
    modalContent: "dhancestryform",
  },

  // SPEC-027 T3. Places and factions filter (§5.4), but cannot sort: they
  // are relations, not columns.
  [PageType.DhCommunity]: {
    columns: [
      {
        fieldKey: DhCommunityMetaField.featureName,
        labelKey: "dhCommunities.fields.featureName.label",
        isFiltrable: false,
      },
      {
        fieldKey: DhCommunityMetaField.placeIds,
        labelKey: "dhCommunities.fields.placeIds.label",
        sortable: false,
      },
      {
        fieldKey: DhCommunityMetaField.factionIds,
        labelKey: "dhCommunities.fields.factionIds.label",
        sortable: false,
      },
      {
        fieldKey: DhCommunityMetaField.origin,
        labelKey: "daggerheart.fields.origin.label",
      },
    ],
    emptyMessageKey: "dhCommunities.page.emptyMessage",
    pageMessagesKey: "dhCommunities.page",
    editModalTitleKey: "dhCommunities.form.editTitle",
    modalContent: "dhcommunityform",
  },

  // SPEC-028 T2. The header filters are §5's tier, type and origin; the
  // numbers are read on the stat block.
  [PageType.DhAdversary]: {
    columns: [
      {
        fieldKey: DhAdversaryMetaField.tier,
        labelKey: "daggerheart.fields.tier.label",
      },
      {
        fieldKey: DhAdversaryMetaField.adversaryType,
        labelKey: "dhAdversaries.fields.adversaryType.label",
      },
      {
        fieldKey: DhAdversaryMetaField.difficulty,
        labelKey: "daggerheart.fields.difficulty.label",
        isFiltrable: false,
      },
      {
        fieldKey: DhAdversaryMetaField.origin,
        labelKey: "daggerheart.fields.origin.label",
      },
    ],
    emptyMessageKey: "dhAdversaries.page.emptyMessage",
    pageMessagesKey: "dhAdversaries.page",
    editModalTitleKey: "dhAdversaries.form.editTitle",
    modalContent: "dhadversaryform",
  },

  // SPEC-028 T3. The header filters are §5's tier, type, origin and place;
  // places filter but cannot sort, being a relation.
  [PageType.DhEnvironment]: {
    columns: [
      {
        fieldKey: DhEnvironmentMetaField.tier,
        labelKey: "daggerheart.fields.tier.label",
      },
      {
        fieldKey: DhEnvironmentMetaField.environmentType,
        labelKey: "dhEnvironments.fields.environmentType.label",
      },
      {
        fieldKey: DhEnvironmentMetaField.placeIds,
        labelKey: "dhEnvironments.fields.placeIds.label",
        sortable: false,
      },
      {
        fieldKey: DhEnvironmentMetaField.origin,
        labelKey: "daggerheart.fields.origin.label",
      },
    ],
    emptyMessageKey: "dhEnvironments.page.emptyMessage",
    pageMessagesKey: "dhEnvironments.page",
    editModalTitleKey: "dhEnvironments.form.editTitle",
    modalContent: "dhenvironmentform",
  },

  // SPEC-029 T2. Every §5 filter is a column's header filter.
  [PageType.DhWeapon]: {
    columns: [
      {
        fieldKey: DhWeaponMetaField.tier,
        labelKey: "daggerheart.fields.tier.label",
      },
      {
        fieldKey: DhWeaponMetaField.slot,
        labelKey: "dhWeapons.fields.slot.label",
      },
      {
        fieldKey: DhWeaponMetaField.trait,
        labelKey: "dhWeapons.fields.trait.label",
      },
      {
        fieldKey: DhWeaponMetaField.range,
        labelKey: "dhWeapons.fields.range.label",
      },
      {
        fieldKey: DhWeaponMetaField.damageType,
        labelKey: "dhWeapons.fields.damageType.label",
      },
      {
        fieldKey: DhWeaponMetaField.burden,
        labelKey: "dhWeapons.fields.burden.label",
      },
      {
        fieldKey: DhWeaponMetaField.origin,
        labelKey: "daggerheart.fields.origin.label",
      },
    ],
    emptyMessageKey: "dhWeapons.page.emptyMessage",
    pageMessagesKey: "dhWeapons.page",
    editModalTitleKey: "dhWeapons.form.editTitle",
    modalContent: "dhweaponform",
  },

  // SPEC-029 T3. The header filters are §5's tier and origin.
  [PageType.DhArmor]: {
    columns: [
      {
        fieldKey: DhArmorMetaField.tier,
        labelKey: "daggerheart.fields.tier.label",
      },
      {
        fieldKey: DhArmorMetaField.major,
        labelKey: "dhArmor.fields.major.label",
        isFiltrable: false,
      },
      {
        fieldKey: DhArmorMetaField.severe,
        labelKey: "dhArmor.fields.severe.label",
        isFiltrable: false,
      },
      {
        fieldKey: DhArmorMetaField.armorScore,
        labelKey: "dhArmor.fields.armorScore.label",
        isFiltrable: false,
      },
      {
        fieldKey: DhArmorMetaField.origin,
        labelKey: "daggerheart.fields.origin.label",
      },
    ],
    emptyMessageKey: "dhArmor.page.emptyMessage",
    pageMessagesKey: "dhArmor.page",
    editModalTitleKey: "dhArmor.form.editTitle",
    modalContent: "dharmorform",
  },

  // SPEC-029 T4. Kind, rarity and origin filter; the roll value sorts, so
  // records sharing one sit together (§5).
  [PageType.DhLoot]: {
    columns: [
      {
        fieldKey: DhLootMetaField.rollValue,
        labelKey: "dhLoot.fields.rollValue.label",
        isFiltrable: false,
      },
      {
        fieldKey: DhLootMetaField.kind,
        labelKey: "dhLoot.fields.kind.label",
      },
      {
        fieldKey: DhLootMetaField.rarity,
        labelKey: "dhLoot.fields.rarity.label",
      },
      {
        fieldKey: DhLootMetaField.origin,
        labelKey: "daggerheart.fields.origin.label",
      },
    ],
    emptyMessageKey: "dhLoot.page.emptyMessage",
    pageMessagesKey: "dhLoot.page",
    editModalTitleKey: "dhLoot.form.editTitle",
    modalContent: "dhlootform",
  },
};

export default listConfig;
export type { ListConfig };
