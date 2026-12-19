"use client";

import { useTranslations } from "next-intl";

import reorderScenes from "@/app/lib/data/campaigns/reorderScenes";
import deleteSceneById from "@/app/lib/data/campaigns/deleteSceneById";
import { SceneWithDetails } from "@/app/lib/data/campaigns/fetchAdventureWithScenes";
import { CurrencyUnit } from "@/app/lib/utils/currency/convertCurrency";
import { ResolvedOption } from "@/app/lib/definitions/types/SelectOption";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import OrderedRowList from "@/app/features/records/list/OrderedRowList";
import RowActions from "@/app/features/records/list/RowActions";

import SceneForm from "./SceneForm";
import SceneSummary from "./SceneSummary";
import SceneRows from "./SceneRows";
import { DhEquipmentOptions } from "./LootForm";

interface SceneListProps {
  /** SPEC-030: which system's scene fields to show and edit. */
  rulesSystem?: GameSystem;
  adventureId: number;
  scenes: SceneWithDetails[];
  currencyUnit: CurrencyUnit;
  zoneOptions: ResolvedOption<number>[];
  npcOptions: ResolvedOption<number>[];
  magicItemOptions: ResolvedOption<number>[];
  treasureOptions: ResolvedOption<number>[];
  /** SPEC-030 T3, Daggerheart only: what a creature row may price. */
  adversaryOptions?: ResolvedOption<number>[];
  /** SPEC-030 T4, Daggerheart only: what a loot row may link. */
  equipmentOptions?: DhEquipmentOptions;
  /** The party a fight's Battle Point budget is built from. */
  partySize?: number;
  /** The adventure's tier, below which an adversary suggests the +1. */
  adventureTier?: number;
  /** SPEC-031, 5e: the level a fight's XP budget is read at. */
  targetLevel?: number;
}

/**
 * An adventure's scenes, in position order (SPEC-013 §5.3/§5.4, T8) — the
 * adventure page's main content. Each scene nests its own creatures and
 * loot (`SceneCreatureList`/`LootList`), edited inline. Outside the
 * metadata layer (ADR-0011), same shape as `AdventureLadder`.
 */
export default function SceneList({
  rulesSystem = "dnd5e",
  adventureId,
  scenes,
  zoneOptions,
  partySize = 4,
  adventureTier = 1,
  targetLevel = 1,
  ...rowOptions
}: SceneListProps) {
  const t = useTranslations("scene.list");
  const zoneName = (zoneId: number | null) =>
    zoneOptions.find((option) => option.value === zoneId)?.label ?? null;

  return (
    <OrderedRowList<SceneWithDetails>
      variant="section"
      title={t("title")}
      addLabel={t("addButton")}
      emptyMessage={t("emptyMessage")}
      items={scenes}
      reorder={(ids) => reorderScenes(adventureId, ids)}
      moveLabels={({ title }) => ({
        moveUpLabel: t("moveUp", { title }),
        moveDownLabel: t("moveDown", { title }),
      })}
      deleteItem={(scene) => deleteSceneById(scene.id)}
      nameOf={(scene) => scene.title}
      renderForm={(scene, onDone) => (
        <SceneForm
          rulesSystem={rulesSystem}
          adventureId={adventureId}
          nextPosition={scene?.position ?? scenes.length + 1}
          zoneOptions={zoneOptions}
          scene={scene}
          onCancel={onDone}
          onSaved={onDone}
        />
      )}
      renderItem={(scene, actions) => (
        <>
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <SceneSummary
              scene={scene}
              rulesSystem={rulesSystem}
              zoneName={zoneName(scene.zoneId)}
              partySize={partySize}
              adventureTier={adventureTier}
              targetLevel={targetLevel}
            />
            <RowActions {...actions} />
          </div>
          <SceneRows
            scene={scene}
            rulesSystem={rulesSystem}
            partySize={partySize}
            {...rowOptions}
          />
        </>
      )}
    />
  );
}
