"use client";

import { SceneWithDetails } from "@/app/lib/data/campaigns/fetchAdventureWithScenes";
import { CurrencyUnit } from "@/app/lib/utils/currency/convertCurrency";
import { ResolvedOption } from "@/app/lib/definitions/types/SelectOption";
import SceneKind from "@/app/lib/definitions/enums/campaign/SceneKind";
import type GameSystem from "@/app/lib/definitions/GameSystem";

import SceneCreatureList from "./SceneCreatureList";
import LootList from "./LootList";
import type { DhEquipmentOptions } from "./LootForm";

interface SceneRowsProps {
  scene: SceneWithDetails;
  rulesSystem: GameSystem;
  partySize: number;
  currencyUnit: CurrencyUnit;
  npcOptions: ResolvedOption<number>[];
  magicItemOptions: ResolvedOption<number>[];
  treasureOptions: ResolvedOption<number>[];
  adversaryOptions?: ResolvedOption<number>[] | undefined;
  equipmentOptions?: DhEquipmentOptions | undefined;
}

/** A scene's creatures beside its loot. */
export default function SceneRows({
  scene,
  rulesSystem,
  partySize,
  currencyUnit,
  npcOptions,
  magicItemOptions,
  treasureOptions,
  adversaryOptions = [],
  equipmentOptions,
}: SceneRowsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 border-t border-rule pt-3 md:grid-cols-2">
      <SceneCreatureList
        rulesSystem={rulesSystem}
        sceneId={scene.id}
        creatures={scene.creatures}
        npcOptions={npcOptions}
        adversaryOptions={adversaryOptions}
        partySize={partySize}
        isFight={scene.kind === SceneKind.Fight}
      />
      <LootList
        rulesSystem={rulesSystem}
        {...(equipmentOptions && { equipmentOptions })}
        sceneId={scene.id}
        loot={scene.loot}
        currencyUnit={currencyUnit}
        magicItemOptions={magicItemOptions}
        treasureOptions={treasureOptions}
      />
    </div>
  );
}
