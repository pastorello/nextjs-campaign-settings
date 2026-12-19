import Loot from "@/app/lib/definitions/interfaces/campaign/Loot";
import {
  CurrencyUnit,
  toDisplayAmount,
  toStoredSilver,
} from "@/app/lib/utils/currency/convertCurrency";

/** A select's "none" entry: no link. */
export const NONE = 0;

/** A loot row as the form edits it: text as typed, links as ids or `NONE`. */
export interface LootDraft {
  description: string;
  quantity: string;
  value: string;
  gold: string;
  magicItemId: number;
  treasureId: number;
  dhWeaponId: number;
  dhArmorId: number;
  dhLootId: number;
}

export type LootLink = keyof Pick<
  LootDraft,
  "magicItemId" | "treasureId" | "dhWeaponId" | "dhArmorId" | "dhLootId"
>;

/** A row links one record at most: 5e's two, Daggerheart's three. */
const LINK_GROUPS: readonly (readonly LootLink[])[] = [
  ["magicItemId", "treasureId"],
  ["dhWeaponId", "dhArmorId", "dhLootId"],
];

const text = (value: number | null | undefined) =>
  value === null || value === undefined ? "" : String(value);
const numberOrNull = (value: string) =>
  value.trim() === "" ? null : Number(value);
const idOrNull = (id: number) => (id === NONE ? null : id);

export function toLootDraft(
  loot: Loot | undefined,
  currencyUnit: CurrencyUnit
): LootDraft {
  return {
    description: loot?.description ?? "",
    quantity: String(loot?.quantity ?? 1),
    value:
      loot?.value == null
        ? ""
        : String(toDisplayAmount(loot.value, currencyUnit)),
    gold: text(loot?.gold),
    magicItemId: loot?.magicItemId ?? NONE,
    treasureId: loot?.treasureId ?? NONE,
    dhWeaponId: loot?.dhWeaponId ?? NONE,
    dhArmorId: loot?.dhArmorId ?? NONE,
    dhLootId: loot?.dhLootId ?? NONE,
  };
}

/** Picking a link clears the others of its group; "none" clears only it. */
export function chooseLink(
  draft: LootDraft,
  field: LootLink,
  id: number
): LootDraft {
  if (id === NONE) return { ...draft, [field]: NONE };
  const group = LINK_GROUPS.find((links) => links.includes(field)) ?? [];
  const cleared = Object.fromEntries(group.map((link) => [link, NONE]));
  return { ...draft, ...cleared, [field]: id };
}

/**
 * The fields a save writes. Each system writes its own (SPEC-030 §9
 * decision 2); 5e's value is typed in the adventure's unit and stored in
 * silver.
 */
export function lootFields(
  draft: LootDraft,
  isDaggerheart: boolean,
  currencyUnit: CurrencyUnit
): Partial<Loot> {
  const common = {
    description: draft.description,
    quantity: Number(draft.quantity),
  };
  if (isDaggerheart) {
    return {
      ...common,
      gold: numberOrNull(draft.gold),
      dhWeaponId: idOrNull(draft.dhWeaponId),
      dhArmorId: idOrNull(draft.dhArmorId),
      dhLootId: idOrNull(draft.dhLootId),
    };
  }
  const value = numberOrNull(draft.value);
  return {
    ...common,
    value: value === null ? null : toStoredSilver(value, currencyUnit),
    magicItemId: idOrNull(draft.magicItemId),
    treasureId: idOrNull(draft.treasureId),
  };
}
