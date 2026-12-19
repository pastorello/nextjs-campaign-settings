import { useTranslations } from "next-intl";

import dhAdversaryTypes from "@/app/lib/config/daggerheart/dhAdversaryTypes";
import dhDamageTypes from "@/app/lib/config/daggerheart/dhDamageTypes";
import dhRanges from "@/app/lib/config/daggerheart/dhRanges";
import DhAdversaryType from "@/app/lib/definitions/enums/daggerheart/DhAdversaryType";
import DhAdversary from "@/app/lib/definitions/interfaces/daggerheart/DhAdversary";
import renderRichText from "@/app/lib/utils/data/renderRichText";
import optionLabel from "@/app/features/daggerheart/shared/optionLabel";
import StatBlockView from "@/app/features/daggerheart/shared/StatBlockView";
import StatBlockFeatures from "@/app/features/daggerheart/shared/StatBlockFeatures";
import StatBlockLine from "@/app/features/daggerheart/shared/StatBlockLine";

import DhAdversaryNumbers from "./DhAdversaryNumbers";
import formatBonus from "./formatBonus";

/**
 * An adversary's stat block (SPEC-028 §5.3), laid out the way a table
 * reads it: tier and type on the band, the description and motives, the
 * numbers in one row, then the attack, the experiences and the features,
 * Fear features marked.
 */
export default function DhAdversaryStatBlock({
  adversary,
  headingLevel,
}: {
  adversary: DhAdversary;
  headingLevel?: "h2" | "h3" | "h4";
}) {
  const t = useTranslations();
  const type = optionLabel(dhAdversaryTypes, adversary.adversaryType, t);
  const headerLine = [
    t("dhAdversaries.statBlock.header", { tier: adversary.tier, type }),
    adversary.adversaryType === (DhAdversaryType.Horde as string) &&
    adversary.hordeDensity !== null
      ? t("dhAdversaries.statBlock.hordeDensity", {
          count: adversary.hordeDensity,
        })
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const experiences = adversary.experiences ?? [];
  const features = adversary.features ?? [];

  return (
    <StatBlockView
      name={adversary.name}
      aliases={adversary.searchAliases}
      headerLine={headerLine}
      image={adversary.image}
      imageAlt={t("dhAdversaries.statBlock.imageAlt", {
        name: adversary.name,
      })}
      testId="dh-adversary-stat-block"
      {...(headingLevel && { headingLevel })}
    >
      {adversary.description && (
        <div className="italic">{renderRichText(adversary.description)}</div>
      )}
      {adversary.motives && (
        <div>
          <p className="font-semibold">
            {t("dhAdversaries.fields.motives.label")}
          </p>
          {renderRichText(adversary.motives)}
        </div>
      )}
      <DhAdversaryNumbers adversary={adversary} />
      <StatBlockLine label={t("dhAdversaries.statBlock.attack")}>
        {adversary.attackName} ·{" "}
        {optionLabel(dhRanges, adversary.attackRange, t)} ·{" "}
        {adversary.attackDamage}{" "}
        {optionLabel(dhDamageTypes, adversary.attackType, t)}
      </StatBlockLine>
      {experiences.length > 0 && (
        <StatBlockLine label={t("dhAdversaries.statBlock.experiences")}>
          {experiences
            .map(
              (experience) =>
                `${experience.name} ${formatBonus(experience.bonus)}`
            )
            .join(", ")}
        </StatBlockLine>
      )}
      <StatBlockFeatures
        title={t("dhAdversaries.statBlock.features")}
        features={features}
      />
    </StatBlockView>
  );
}
