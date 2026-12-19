"use client";

import { useTranslations } from "next-intl";

import reorderLoot from "@/app/lib/data/campaigns/reorderLoot";
import deleteLootById from "@/app/lib/data/campaigns/deleteLootById";
import Loot from "@/app/lib/definitions/interfaces/campaign/Loot";
import { CurrencyUnit } from "@/app/lib/utils/currency/convertCurrency";
import { ResolvedOption } from "@/app/lib/definitions/types/SelectOption";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import OrderedRowList from "@/app/features/records/list/OrderedRowList";
import RowActions from "@/app/features/records/list/RowActions";

import LootForm, { DhEquipmentOptions } from "./LootForm";
import LootSummary from "./LootSummary";

interface LootListProps {
  /** SPEC-030 T4: Daggerheart rows hold gold and SPEC-029's equipment. */
  rulesSystem?: GameSystem;
  equipmentOptions?: DhEquipmentOptions;
  sceneId: number;
  loot: Loot[];
  currencyUnit: CurrencyUnit;
  magicItemOptions: ResolvedOption<number>[];
  treasureOptions: ResolvedOption<number>[];
}

/**
 * A scene's loot rows, in position order (SPEC-013 §5, T8) — the third of
 * the three nested ordered collections `SceneList` renders per scene.
 * Outside the metadata layer (ADR-0011), same shape as `SceneCreatureList`.
 */
export default function LootList({
  rulesSystem = "dnd5e",
  equipmentOptions,
  sceneId,
  loot,
  currencyUnit,
  magicItemOptions,
  treasureOptions,
}: LootListProps) {
  const t = useTranslations("loot.list");
  const options = {
    currencyUnit,
    magicItemOptions,
    treasureOptions,
    ...(equipmentOptions && { equipmentOptions }),
  };

  return (
    <OrderedRowList<Loot>
      variant="nested"
      title={t("title")}
      addLabel={t("addButton")}
      emptyMessage={t("emptyMessage")}
      items={loot}
      reorder={(ids) => reorderLoot(sceneId, ids)}
      moveLabels={({ description }) => ({
        moveUpLabel: t("moveUp", { description }),
        moveDownLabel: t("moveDown", { description }),
      })}
      deleteItem={(row) => deleteLootById(row.id)}
      nameOf={(row) => row.description}
      renderForm={(row, onDone) => (
        <LootForm
          sceneId={sceneId}
          nextPosition={row?.position ?? loot.length + 1}
          rulesSystem={rulesSystem}
          {...options}
          loot={row}
          onCancel={onDone}
          onSaved={onDone}
        />
      )}
      renderItem={(row, actions) => (
        <>
          <LootSummary row={row} {...options} />
          <RowActions {...actions} />
        </>
      )}
    />
  );
}
