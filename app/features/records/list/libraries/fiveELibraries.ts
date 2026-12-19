import { createElement } from "react";

import PageType from "@/app/lib/definitions/types/PageType";
import isPageInSystem from "@/app/lib/config/isPageInSystem";
import richTextValuesOf from "@/app/lib/utils/richText/richTextValuesOf";
import { fetchFilteredDeities } from "@/app/lib/data/deities/fetchFilteredDeities";
import { fetchFilteredMagicItems } from "@/app/lib/data/magicitems/fetchFilteredMagicItems";
import { fetchFilteredNpc } from "@/app/lib/data/npc/fetchFilteredNpc";
import { fetchFilteredSpells } from "@/app/lib/data/spells/fetchFilteredSpells";
import { fetchFilteredFactions } from "@/app/lib/data/faction/fetchFilteredFactions";
import { fetchFilteredTreasures } from "@/app/lib/data/treasure/fetchFilteredTreasures";
import fetchFactionRosters from "@/app/lib/data/faction/fetchFactionRosters";
import fetchFactionCommunities from "@/app/lib/data/dhCommunities/fetchFactionCommunities";
import fetchFieldOptions from "@/app/lib/data/options/fetchFieldOptions";
import fetchDerivedAncestry from "@/app/lib/data/maps/fetchDerivedAncestry";
import { toDerivedPlacements } from "@/app/modules/maps/lib/utils/deriveEntityAncestry";
import type { LinkableEntityType } from "@/app/modules/maps/types/poi";
import DeityLibrary from "@/app/features/deities/DeityLibrary";
import MagicItemLibrary from "@/app/features/magic-items/MagicItemLibrary";
import NpcLibrary from "@/app/features/npc/NpcLibrary";
import SpellLibrary from "@/app/features/spells/SpellLibrary";
import FactionLibrary from "@/app/features/factions/FactionLibrary";
import TreasureLibrary from "@/app/features/treasures/TreasureLibrary";
import type { LibraryLoader } from "./librarySection";

/**
 * Where each record sits in the world tree (SPEC-004 T5a), as plain
 * strings, since the libraries are client components.
 */
const placementsFor = async (linkedType: LinkableEntityType) =>
  toDerivedPlacements(await fetchDerivedAncestry(linkedType));

type FiveEPage =
  | PageType.Spell
  | PageType.Npc
  | PageType.Deity
  | PageType.MagicItem
  | PageType.Faction
  | PageType.Treasure;

/** The 5e and shared domains' public libraries. */
export const FIVE_E_LIBRARIES: Record<FiveEPage, LibraryLoader> = {
  [PageType.Spell]: async (searchParams) => {
    const items = await fetchFilteredSpells(searchParams);
    return {
      library: createElement(SpellLibrary, { items }),
      linkValues: richTextValuesOf(PageType.Spell, items),
      mentions: { domain: "spells", items },
    };
  },
  [PageType.Npc]: async (searchParams) => {
    const items = await fetchFilteredNpc(searchParams);
    return {
      library: createElement(NpcLibrary, {
        items,
        placements: await placementsFor("npc"),
        optionBundle: { faction: await fetchFieldOptions("faction") },
      }),
      linkValues: richTextValuesOf(PageType.Npc, items),
      mentions: { domain: "npc", items },
    };
  },
  [PageType.Deity]: async (searchParams) => {
    const items = await fetchFilteredDeities(searchParams);
    return {
      library: createElement(DeityLibrary, {
        items,
        placements: await placementsFor("deity"),
      }),
      mentions: { domain: "deities", items },
    };
  },
  [PageType.MagicItem]: async (searchParams) => {
    const items = await fetchFilteredMagicItems(searchParams);
    return {
      library: createElement(MagicItemLibrary, { items }),
      linkValues: richTextValuesOf(PageType.MagicItem, items),
      mentions: { domain: "magicItems", items },
    };
  },
  [PageType.Faction]: async (searchParams, system) => {
    const items = await fetchFilteredFactions(searchParams);
    return {
      library: createElement(FactionLibrary, {
        items,
        rosters: await fetchFactionRosters(),
        // SPEC-027 §5.6: a faction's communities, under a system that has them.
        ...(isPageInSystem(PageType.DhCommunity, system) && {
          communities: await fetchFactionCommunities(),
        }),
      }),
      linkValues: richTextValuesOf(PageType.Faction, items),
      mentions: { domain: "factions", items },
    };
  },
  [PageType.Treasure]: async (searchParams) => {
    const items = await fetchFilteredTreasures(searchParams);
    return {
      library: createElement(TreasureLibrary, { items }),
      linkValues: richTextValuesOf(PageType.Treasure, items),
    };
  },
};
