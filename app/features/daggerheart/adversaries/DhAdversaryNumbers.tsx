import { useTranslations } from "next-intl";

import DhAdversary from "@/app/lib/definitions/interfaces/daggerheart/DhAdversary";
import { StatBlockNumber } from "@/app/features/daggerheart/shared/StatBlockView";

import formatBonus from "./formatBonus";

/** An adversary's numbers row: Difficulty, thresholds, HP, Stress, attack. */
export default function DhAdversaryNumbers({
  adversary,
}: {
  adversary: DhAdversary;
}) {
  const t = useTranslations();
  const thresholds =
    adversary.majorThreshold !== null && adversary.severeThreshold !== null
      ? `${adversary.majorThreshold}/${adversary.severeThreshold}`
      : t("dhAdversaries.statBlock.noThresholds");
  return (
    <dl className="flex flex-wrap gap-x-6 gap-y-2 border-y border-rule py-2">
      <StatBlockNumber
        label={t("daggerheart.fields.difficulty.label")}
        value={adversary.difficulty}
      />
      <StatBlockNumber
        label={t("dhAdversaries.statBlock.thresholds")}
        value={thresholds}
      />
      <StatBlockNumber
        label={t("dhAdversaries.fields.hp.label")}
        value={adversary.hp}
      />
      <StatBlockNumber
        label={t("dhAdversaries.fields.stress.label")}
        value={adversary.stress}
      />
      <StatBlockNumber
        label={t("dhAdversaries.fields.attackModifier.label")}
        value={formatBonus(adversary.attackModifier)}
      />
    </dl>
  );
}
