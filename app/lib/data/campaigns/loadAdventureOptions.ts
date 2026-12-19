import "server-only";

import fetchFieldOptions from "@/app/lib/data/options/fetchFieldOptions";
import type { ResolvedOption } from "@/app/lib/definitions/types/SelectOption";

const none = (): Promise<ResolvedOption<number>[]> => Promise.resolve([]);

/**
 * The records an adventure page's scenes may link: places, NPCs, magic
 * items and treasures; under Daggerheart also adversaries (SPEC-030 T3) and
 * equipment for the loot (T4), which a 5e adventure has none of.
 */
export default async function loadAdventureOptions(isDaggerheart: boolean) {
  const forDaggerheart = (field: Parameters<typeof fetchFieldOptions>[0]) =>
    isDaggerheart ? fetchFieldOptions(field) : none();
  const [
    zoneOptions,
    npcOptions,
    magicItemOptions,
    treasureOptions,
    adversaryOptions,
    weapons,
    armor,
    loot,
  ] = await Promise.all([
    fetchFieldOptions("zone"),
    fetchFieldOptions("npc"),
    fetchFieldOptions("magicitems"),
    fetchFieldOptions("treasure"),
    forDaggerheart("dhAdversary"),
    forDaggerheart("dhWeapon"),
    forDaggerheart("dhArmor"),
    forDaggerheart("dhLoot"),
  ]);

  return {
    zoneOptions,
    npcOptions,
    magicItemOptions,
    treasureOptions,
    adversaryOptions,
    equipmentOptions: { weapons, armor, loot },
  };
}
