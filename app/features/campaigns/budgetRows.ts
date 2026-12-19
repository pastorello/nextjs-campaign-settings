import type { getTranslations } from "next-intl/server";

import { toDisplayAmount } from "@/app/lib/utils/currency/convertCurrency";
import { formatGold } from "@/app/lib/utils/daggerheart/gold";

import type { BudgetPanelProps } from "./BudgetPanel";

/**
 * Each category's figures, as shown: an unset target reads "—", currency
 * in the adventure's unit, gold in handfuls. Daggerheart has no XP and no
 * silver, and 5e no handfuls (SPEC-030 §5).
 */
export default function budgetRows(
  {
    rulesSystem = "dnd5e",
    totals,
    currencyUnit,
    xpTarget,
    currencyTarget,
    permanentItemTarget,
    consumableTarget,
    goldTarget = null,
  }: BudgetPanelProps,
  t: Awaited<ReturnType<typeof getTranslations>>
) {
  const isDaggerheart = rulesSystem === "daggerheart";
  const gold = (handfuls: number) =>
    formatGold(handfuls, (unit, count) =>
      t(`daggerheart.gold.${unit}`, { count })
    );

  const currencyDisplayTarget =
    currencyTarget === null
      ? null
      : toDisplayAmount(currencyTarget, currencyUnit);
  const currencyAssigned = toDisplayAmount(
    totals.currency.assigned,
    currencyUnit
  );
  const currencyFound = toDisplayAmount(totals.currency.found, currencyUnit);

  const allRows = [
    {
      key: "xp",
      label: t("budget.categories.xp"),
      target: xpTarget,
      assigned: totals.xp.assigned,
      found: totals.xp.found,
    },
    {
      key: "currency",
      label: `${t("budget.categories.currency")} (${t(`adventure.currencyUnits.${currencyUnit}`)})`,
      target: currencyDisplayTarget,
      assigned: currencyAssigned,
      found: currencyFound,
    },
    {
      key: "gold",
      label: t("budget.categories.gold"),
      target: goldTarget,
      assigned: totals.gold.assigned,
      found: totals.gold.found,
      format: gold,
    },
    {
      key: "permanentItems",
      label: t("budget.categories.permanentItems"),
      target: permanentItemTarget,
      assigned: totals.permanentItems.assigned,
      found: totals.permanentItems.found,
    },
    {
      key: "consumables",
      label: t("budget.categories.consumables"),
      target: consumableTarget,
      assigned: totals.consumables.assigned,
      found: totals.consumables.found,
    },
  ];
  const notInSystem = isDaggerheart ? ["xp", "currency"] : ["gold"];
  return allRows
    .filter((row) => !notInSystem.includes(row.key))
    .map(({ format = String, ...row }) => ({
      ...row,
      target: row.target === null ? "—" : format(row.target),
      assigned: format(row.assigned),
      remaining: row.target === null ? "—" : format(row.target - row.assigned),
      found: format(row.found),
      missed: format(row.assigned - row.found),
    }));
}
