"use client";

import { useTranslations } from "next-intl";

import type PlaceDeletionImpact from "@/app/lib/definitions/interfaces/maps/PlaceDeletionImpact";
import RemovalOutcome from "@/app/lib/definitions/types/RemovalOutcome";
import PlaceDeletionImpactLines from "./PlaceDeletionImpactLines";
import RemovalOutcomeChoices from "./RemovalOutcomeChoices";

interface PlaceRemovalChoicesProps {
  impact: PlaceDeletionImpact;
  placeTitle: string;
  parentTitle: string;
  value: RemovalOutcome | null;
  onChange: (outcome: RemovalOutcome) => void;
}

/**
 * "Off this map, or gone for good?" for a place (SPEC-023 §5). One set of
 * counts serves both answers: what a delete scatters is what an un-place
 * keeps where it is, on the place's own map.
 */
export default function PlaceRemovalChoices({
  impact,
  placeTitle,
  parentTitle,
  value,
  onChange,
}: PlaceRemovalChoicesProps) {
  const t = useTranslations("geography.removePlace");
  return (
    <RemovalOutcomeChoices
      name="remove-place-outcome"
      legend={t("chooseLegend")}
      value={value}
      onChange={onChange}
      options={[
        {
          outcome: RemovalOutcome.unplace,
          label: t("outcomes.unplaceLabel"),
          detail: (
            <>
              <p>{t("outcomes.unplaceSummary", { title: placeTitle })}</p>
              <p>{t("outcomes.unplaceKeeps", { count: impact.placeCount })}</p>
              {impact.npcCount + impact.deityCount > 0 && (
                <p>{t("outcomes.unplaceEntities")}</p>
              )}
            </>
          ),
        },
        {
          outcome: RemovalOutcome.delete,
          label: t("outcomes.deleteLabel"),
          isDestructive: true,
          detail: (
            <>
              <p>{t("outcomes.deleteSummary", { title: placeTitle })}</p>
              <PlaceDeletionImpactLines
                impact={impact}
                parentTitle={parentTitle}
              />
            </>
          ),
        },
      ]}
    />
  );
}
