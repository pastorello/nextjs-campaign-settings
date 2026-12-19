"use client";

import { useTranslations } from "next-intl";

import adventureMeta from "@/app/lib/config/campaigns/adventureMeta";
import currencyUnits from "@/app/lib/config/campaigns/currency-units";
import AdventureMetaField from "@/app/lib/definitions/enums/campaign/AdventureMetaField";
import { CurrencyUnit } from "@/app/lib/utils/currency/convertCurrency";
import resolveOptions from "@/app/lib/utils/data/resolveOptions";
import TextInput from "@/app/features/records/forms/inputs/TextInput";
import Select from "@/app/features/records/forms/inputs/Select";

import {
  changeCurrencyUnit,
  type AdventureInfoDraft,
} from "./adventureInfoDraft";

type TextField = Exclude<
  keyof AdventureInfoDraft,
  "currencyUnit" | "title" | "targetLevel" | "synopsis"
>;

interface AdventureTargetFieldsProps {
  draft: AdventureInfoDraft;
  onChange: (draft: AdventureInfoDraft) => void;
  isDaggerheart: boolean;
}

/**
 * An adventure's budget targets: gold under Daggerheart, XP and currency
 * (in a unit of the DM's choice) under 5e, and the item counts under both.
 */
export default function AdventureTargetFields({
  draft,
  onChange,
  isDaggerheart,
}: AdventureTargetFieldsProps) {
  const t = useTranslations();
  const field = (name: TextField) => (
    <TextInput
      key={name}
      label={t(adventureMeta[AdventureMetaField[name]].labelKey)}
      value={draft[name]}
      onChange={(value) => onChange({ ...draft, [name]: String(value) })}
    />
  );

  return (
    <>
      {isDaggerheart ? (
        field("goldTarget")
      ) : (
        <>
          {field("xpTarget")}
          <Select
            label={t(adventureMeta[AdventureMetaField.currencyUnit].labelKey)}
            value={draft.currencyUnit}
            options={resolveOptions(currencyUnits, t)}
            onChange={(value) =>
              onChange(changeCurrencyUnit(draft, value as CurrencyUnit))
            }
          />
          {field("currencyTarget")}
        </>
      )}
      {field("permanentItemTarget")}
      {field("consumableTarget")}
    </>
  );
}
