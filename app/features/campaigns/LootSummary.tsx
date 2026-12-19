"use client";

import { useTranslations } from "next-intl";

import setLootTaken from "@/app/lib/data/campaigns/setLootTaken";
import Loot from "@/app/lib/definitions/interfaces/campaign/Loot";
import {
  CurrencyUnit,
  toDisplayAmount,
} from "@/app/lib/utils/currency/convertCurrency";
import { ResolvedOption } from "@/app/lib/definitions/types/SelectOption";
import { formatGold } from "@/app/lib/utils/daggerheart/gold";

import type { DhEquipmentOptions } from "./LootForm";
import CheckOffControl from "./CheckOffControl";

function optionLabel(
  options: ResolvedOption<number>[] | undefined,
  id: number | null | undefined
): string | null {
  if (id == null) return null;
  return options?.find((option) => option.value === id)?.label ?? null;
}

interface LootSummaryProps {
  row: Loot;
  currencyUnit: CurrencyUnit;
  magicItemOptions: ResolvedOption<number>[];
  treasureOptions: ResolvedOption<number>[];
  equipmentOptions?: DhEquipmentOptions | undefined;
}

/** One loot row as read: quantity, value, linked records and "Preso". */
export default function LootSummary({
  row,
  currencyUnit,
  magicItemOptions,
  treasureOptions,
  equipmentOptions,
}: LootSummaryProps) {
  const t = useTranslations();
  const links = [
    optionLabel(magicItemOptions, row.magicItemId),
    optionLabel(treasureOptions, row.treasureId),
  ];
  const equipment =
    optionLabel(equipmentOptions?.weapons, row.dhWeaponId) ??
    optionLabel(equipmentOptions?.armor, row.dhArmorId) ??
    optionLabel(equipmentOptions?.loot, row.dhLootId);

  return (
    <div className="grow basis-48">
      <span className="font-medium">{row.description}</span>
      <span className="ml-2 text-ink-muted">×{row.quantity}</span>
      {row.value !== null && (
        <span className="ml-2 text-ink-muted">
          {toDisplayAmount(row.value, currencyUnit)}{" "}
          {t(`adventure.currencyUnits.${currencyUnit}`)}
        </span>
      )}
      {links.map(
        (label, index) =>
          label && (
            <span key={index} className="ml-2 text-ink-muted">
              ({label})
            </span>
          )
      )}
      {row.gold != null && (
        <span className="ml-2 text-ink-muted">
          {formatGold(row.gold, (unit, count) =>
            t(`daggerheart.gold.${unit}`, { count })
          )}
        </span>
      )}
      {equipment && <span className="ml-2 text-ink-muted">({equipment})</span>}
      <div className="mt-1 max-w-[120px]">
        <CheckOffControl
          label={t("loot.checkOff.label")}
          checked={row.taken}
          onToggle={(next) => setLootTaken(row.id, next)}
          errorMessage={t("common.checkOff.failed")}
        />
      </div>
    </div>
  );
}
