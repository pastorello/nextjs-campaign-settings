"use client";

import { useTranslations } from "next-intl";

import type LandmarkDeletionImpact from "@/app/lib/definitions/interfaces/maps/LandmarkDeletionImpact";
import RemovalOutcome from "@/app/lib/definitions/types/RemovalOutcome";
import RemovalOutcomeChoices from "./RemovalOutcomeChoices";

interface LandmarkRemovalChoicesProps {
  impact: LandmarkDeletionImpact;
  landmarkTitle: string;
  /** The enclosing place, where a deleted landmark's characters stay. */
  parentTitle: string;
  value: RemovalOutcome | null;
  onChange: (outcome: RemovalOutcome) => void;
}

/**
 * SPEC-023's two outcomes, worded for a landmark. It has no children, so
 * only the characters count: since TD-147 a delete leaves them in the
 * enclosing place, and an un-place keeps them attached.
 */
export default function LandmarkRemovalChoices({
  impact,
  landmarkTitle,
  parentTitle,
  value,
  onChange,
}: LandmarkRemovalChoicesProps) {
  const t = useTranslations("geography.removeLandmark");
  const { npcCount, deityCount } = impact;
  return (
    <RemovalOutcomeChoices
      name="remove-landmark-outcome"
      legend={t("legend")}
      value={value}
      onChange={onChange}
      options={[
        {
          outcome: RemovalOutcome.unplace,
          label: t("outcomes.unplaceLabel"),
          detail: (
            <p>{t("outcomes.unplaceSummary", { title: landmarkTitle })}</p>
          ),
        },
        {
          outcome: RemovalOutcome.delete,
          label: t("outcomes.deleteLabel"),
          isDestructive: true,
          detail: (
            <>
              <p>{t("outcomes.deleteSummary", { title: landmarkTitle })}</p>
              {npcCount + deityCount === 0 && (
                <p>{t("outcomes.deleteNoEntities")}</p>
              )}
              {npcCount > 0 && (
                <p>
                  {t("outcomes.deleteNpcs", { count: npcCount, parentTitle })}
                </p>
              )}
              {deityCount > 0 && (
                <p>
                  {t("outcomes.deleteDeities", {
                    count: deityCount,
                    parentTitle,
                  })}
                </p>
              )}
            </>
          ),
        },
      ]}
    />
  );
}
