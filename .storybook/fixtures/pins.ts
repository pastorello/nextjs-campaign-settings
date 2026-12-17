import PageType from "@/app/lib/definitions/types/PageType";
import type PinnedEntry from "@/app/lib/definitions/types/PinnedEntry";

import { harpoon } from "./daggerheart";
import { aldric, factionOptions, npcPlacements } from "./npcs";
import { frostBlade } from "./spells";

/**
 * A DM's quick-reference panel (SPEC-040 §5.3): three pins across domains,
 * in the DM's order.
 */
export const pinnedEntries: PinnedEntry[] = [
  { pinId: "pin-spell", domain: PageType.Spell, item: frostBlade },
  {
    pinId: "pin-npc",
    domain: PageType.Npc,
    item: aldric,
    placement: npcPlacements[aldric.id],
    optionBundle: factionOptions,
  },
  { pinId: "pin-weapon", domain: PageType.DhWeapon, item: harpoon },
];
