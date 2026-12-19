"use client";

import { useTranslations } from "next-intl";

import lootMeta from "@/app/lib/config/campaigns/lootMeta";
import LootMetaField from "@/app/lib/definitions/enums/campaign/LootMetaField";
import { CurrencyUnit } from "@/app/lib/utils/currency/convertCurrency";
import { ResolvedOption } from "@/app/lib/definitions/types/SelectOption";
import TextInput from "@/app/features/records/forms/inputs/TextInput";
import Select from "@/app/features/records/forms/inputs/Select";

import { NONE, chooseLink, type LootDraft, type LootLink } from "./lootDraft";

/** SPEC-029's catalogues a Daggerheart loot row may link, one at most. */
export interface DhEquipmentOptions {
  weapons: ResolvedOption<number>[];
  armor: ResolvedOption<number>[];
  loot: ResolvedOption<number>[];
}

interface LootSystemFieldsProps {
  draft: LootDraft;
  onChange: (draft: LootDraft) => void;
  isDaggerheart: boolean;
  currencyUnit: CurrencyUnit;
  magicItemOptions: ResolvedOption<number>[];
  treasureOptions: ResolvedOption<number>[];
  equipmentOptions: DhEquipmentOptions;
}

/**
 * The fields a loot row has under its system: 5e's value and its magic
 * item or treasure; Daggerheart's gold and its weapon, armor or loot.
 */
export default function LootSystemFields({
  draft,
  onChange,
  isDaggerheart,
  currencyUnit,
  magicItemOptions,
  treasureOptions,
  equipmentOptions,
}: LootSystemFieldsProps) {
  const t = useTranslations();
  const amountField = isDaggerheart ? "gold" : "value";
  const amountLabel = isDaggerheart
    ? t(lootMeta[LootMetaField.gold].labelKey)
    : `${t(lootMeta[LootMetaField.value].labelKey)} (${t(`adventure.currencyUnits.${currencyUnit}`)})`;
  const links: [LootLink, ResolvedOption<number>[]][] = isDaggerheart
    ? [
        ["dhWeaponId", equipmentOptions.weapons],
        ["dhArmorId", equipmentOptions.armor],
        ["dhLootId", equipmentOptions.loot],
      ]
    : [
        ["magicItemId", magicItemOptions],
        ["treasureId", treasureOptions],
      ];

  return (
    <>
      <TextInput
        label={amountLabel}
        value={draft[amountField]}
        onChange={(value) =>
          onChange({ ...draft, [amountField]: String(value) })
        }
      />
      {links.map(([field, options]) => (
        <Select
          key={field}
          label={t(lootMeta[LootMetaField[field]].labelKey)}
          value={draft[field]}
          options={[
            { value: NONE, label: t(`loot.fields.${field}.noneOption`) },
            ...options,
          ]}
          onChange={(value) =>
            onChange(chooseLink(draft, field, Number(value)))
          }
        />
      ))}
    </>
  );
}
