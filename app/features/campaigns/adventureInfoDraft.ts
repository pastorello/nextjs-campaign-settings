import Adventure from "@/app/lib/definitions/interfaces/campaign/Adventure";
import {
  CurrencyUnit,
  toDisplayAmount,
  toStoredSilver,
} from "@/app/lib/utils/currency/convertCurrency";

/** An adventure's own fields as the form edits them: numbers as typed. */
export interface AdventureInfoDraft {
  title: string;
  targetLevel: string;
  synopsis: string;
  xpTarget: string;
  currencyUnit: CurrencyUnit;
  currencyTarget: string;
  permanentItemTarget: string;
  consumableTarget: string;
  goldTarget: string;
}

const text = (value: number | null | undefined) =>
  value === null || value === undefined ? "" : String(value);
const numberOrNull = (value: string) =>
  value.trim() === "" ? null : Number(value);

function toAmountInput(silver: number | null, unit: CurrencyUnit): string {
  return silver === null ? "" : String(toDisplayAmount(silver, unit));
}

function fromAmountInput(raw: string, unit: CurrencyUnit): number | null {
  if (raw.trim() === "") return null;
  return toStoredSilver(Number(raw), unit);
}

export function toAdventureInfoDraft(adventure: Adventure): AdventureInfoDraft {
  const currencyUnit = (adventure.currencyUnit ?? "silver") as CurrencyUnit;
  return {
    title: adventure.title,
    targetLevel: String(adventure.targetLevel),
    synopsis: adventure.synopsis ?? "",
    xpTarget: text(adventure.xpTarget),
    currencyUnit,
    currencyTarget: toAmountInput(adventure.currencyTarget, currencyUnit),
    permanentItemTarget: text(adventure.permanentItemTarget),
    consumableTarget: text(adventure.consumableTarget),
    goldTarget: text(adventure.goldTarget),
  };
}

/**
 * Re-derives the typed target through stored silver, so switching units
 * mid-edit never changes what gets saved (§6: switching units rewrites no
 * stored value).
 */
export function changeCurrencyUnit(
  draft: AdventureInfoDraft,
  unit: CurrencyUnit
): AdventureInfoDraft {
  const silver = fromAmountInput(draft.currencyTarget, draft.currencyUnit);
  return {
    ...draft,
    currencyUnit: unit,
    currencyTarget: toAmountInput(silver, unit),
  };
}

/** The fields a save writes; each system its own (SPEC-030 §9 decision 2). */
export function adventureInfoFields(
  draft: AdventureInfoDraft,
  isDaggerheart: boolean
): Partial<Adventure> {
  return {
    title: draft.title,
    targetLevel: Number(draft.targetLevel),
    synopsis: draft.synopsis.trim() === "" ? null : draft.synopsis,
    ...(isDaggerheart
      ? { goldTarget: numberOrNull(draft.goldTarget) }
      : {
          xpTarget: numberOrNull(draft.xpTarget),
          currencyTarget: fromAmountInput(
            draft.currencyTarget,
            draft.currencyUnit
          ),
          currencyUnit: draft.currencyUnit,
        }),
    permanentItemTarget: numberOrNull(draft.permanentItemTarget),
    consumableTarget: numberOrNull(draft.consumableTarget),
  };
}
