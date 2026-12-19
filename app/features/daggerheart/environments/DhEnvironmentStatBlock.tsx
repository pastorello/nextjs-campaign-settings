import { useTranslations } from "next-intl";

import dhEnvironmentTypes from "@/app/lib/config/daggerheart/dhEnvironmentTypes";
import DhEnvironment from "@/app/lib/definitions/interfaces/daggerheart/DhEnvironment";
import useGameSystem from "@/app/lib/hooks/useGameSystem";
import renderRichText from "@/app/lib/utils/data/renderRichText";
import { dashboardPath } from "@/i18n/dashboardPath";
import optionLabel from "@/app/features/daggerheart/shared/optionLabel";
import StatBlockView, {
  StatBlockNumber,
} from "@/app/features/daggerheart/shared/StatBlockView";
import StatBlockFeatures from "@/app/features/daggerheart/shared/StatBlockFeatures";
import StatBlockLine from "@/app/features/daggerheart/shared/StatBlockLine";
import StatBlockLinks from "@/app/features/daggerheart/shared/StatBlockLinks";

/**
 * An environment's stat block (SPEC-028 §5.3): tier and type on the band,
 * the description and impulses, the Difficulty, the potential adversaries
 * — each linking to its own block — and the free-text rest, the places it
 * describes (each opening its map), then the features with their
 * questions.
 */
export default function DhEnvironmentStatBlock({
  environment,
  headingLevel,
}: {
  environment: DhEnvironment;
  headingLevel?: "h2" | "h3" | "h4";
}) {
  const t = useTranslations();
  const system = useGameSystem();
  const type = optionLabel(dhEnvironmentTypes, environment.environmentType, t);
  const adversaries = environment.adversaries ?? [];
  const places = environment.places ?? [];
  const features = environment.features ?? [];

  return (
    <StatBlockView
      name={environment.name}
      aliases={environment.searchAliases}
      headerLine={t("dhEnvironments.statBlock.header", {
        tier: environment.tier,
        type,
      })}
      image={environment.image}
      imageAlt={t("dhEnvironments.statBlock.imageAlt", {
        name: environment.name,
      })}
      testId="dh-environment-stat-block"
      {...(headingLevel && { headingLevel })}
    >
      {environment.description && (
        <div className="italic">{renderRichText(environment.description)}</div>
      )}
      {environment.impulses && (
        <StatBlockLine label={t("dhEnvironments.statBlock.impulses")}>
          {environment.impulses}
        </StatBlockLine>
      )}
      <dl className="flex flex-wrap gap-x-6 gap-y-2 border-y border-rule py-2">
        <StatBlockNumber
          label={t("daggerheart.fields.difficulty.label")}
          value={environment.difficulty}
        />
      </dl>
      {(adversaries.length > 0 || environment.otherAdversaries) && (
        <StatBlockLine label={t("dhEnvironments.statBlock.adversaries")}>
          <StatBlockLinks
            links={adversaries.map((adversary) => ({
              ...adversary,
              href: dashboardPath(
                system,
                `/adversaries?query=${encodeURIComponent(adversary.name)}&view=cards`
              ),
            }))}
          />
          {adversaries.length > 0 && environment.otherAdversaries && ", "}
          {environment.otherAdversaries}
        </StatBlockLine>
      )}
      {places.length > 0 && (
        <StatBlockLine label={t("dhEnvironments.statBlock.places")}>
          <StatBlockLinks
            links={places.map((place) => ({
              ...place,
              href: dashboardPath(system, `/geography?place=${place.id}`),
            }))}
          />
        </StatBlockLine>
      )}
      <StatBlockFeatures
        title={t("dhEnvironments.statBlock.features")}
        features={features}
      />
    </StatBlockView>
  );
}
