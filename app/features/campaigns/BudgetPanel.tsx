import { getTranslations } from "next-intl/server";

import { BudgetTotals } from "@/app/lib/data/campaigns/getBudgetTotals";
import { CurrencyUnit } from "@/app/lib/utils/currency/convertCurrency";
import SectionTitle from "@/app/components/typography/SectionTitle";
import type GameSystem from "@/app/lib/definitions/GameSystem";

import budgetRows from "./budgetRows";

export interface BudgetPanelProps {
  /**
   * SPEC-030: Daggerheart counts milestones and items, not XP, silver or
   * hero points.
   */
  rulesSystem?: GameSystem;
  totals: BudgetTotals;
  currencyUnit: CurrencyUnit;
  xpTarget: number | null;
  currencyTarget: number | null;
  permanentItemTarget: number | null;
  consumableTarget: number | null;
  /** SPEC-030 T4: a Daggerheart adventure's gold target, in handfuls. */
  goldTarget?: number | null;
}

/**
 * The adventure's budget panel (SPEC-013 §5.6, T9) — for each of
 * experience, currency, permanent items and consumables: target, assigned
 * and found (`getBudgetTotals`, T5), plus the two named differences — what
 * is left to place (`target - assigned`) and what the party missed
 * (`assigned - found`). An unset target reads "—", never 0 (§5's edge
 * case). Currency figures are converted to the adventure's display unit at
 * the render boundary; the stored value stays silver throughout
 * (`convertCurrency.ts`). A server component — `revalidatePath` in the
 * check-off actions plus the adventure page's `router.refresh()` are what
 * makes it update without a full page reload, not client state here.
 */
export default async function BudgetPanel(props: BudgetPanelProps) {
  const { rulesSystem = "dnd5e", totals } = props;
  const t = await getTranslations();
  const isDaggerheart = rulesSystem === "daggerheart";
  const rows = budgetRows(props, t);

  return (
    <div className="mb-6 rounded-lg border border-rule bg-surface-raised p-4">
      <SectionTitle className="mb-3">{t("budget.title")}</SectionTitle>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b-2 border-accent text-left font-display text-sm uppercase tracking-[.08em] text-ink-muted">
              {COLUMNS.map((column) => (
                <th
                  key={column}
                  className={`py-1 font-medium ${column === "missed" ? "" : "pr-4"}`}
                >
                  {t(`budget.columns.${column}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} className="border-t border-rule">
                <td className="py-1 pr-4">{row.label}</td>
                <td className="py-1 pr-4">{row.target}</td>
                <td className="py-1 pr-4">{row.assigned}</td>
                <td className="py-1 pr-4">{row.remaining}</td>
                <td className="py-1 pr-4">{row.found}</td>
                <td className="py-1">{row.missed}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {isDaggerheart ? (
        <p className="mt-3 text-sm text-ink-muted">
          {t("budget.milestones.title")}: {t("budget.milestones.planned")}{" "}
          {totals.milestones.planned} · {t("budget.milestones.reached")}{" "}
          {totals.milestones.reached}
        </p>
      ) : (
        <p className="mt-3 text-sm text-ink-muted">
          {t("budget.heroPoints")}: {totals.heroPoints}
        </p>
      )}
    </div>
  );
}

const COLUMNS = [
  "category",
  "target",
  "assigned",
  "remaining",
  "found",
  "missed",
] as const;
