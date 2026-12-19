"use client";

import { useTranslations } from "next-intl";

import type PlaceDeletionImpact from "@/app/lib/definitions/interfaces/maps/PlaceDeletionImpact";

/**
 * What deleting a place costs (SPEC-010 rules 2–3): its children move up to
 * `parentTitle` and lose their position, its characters lose their place.
 */
export default function PlaceDeletionImpactLines({
  impact,
  parentTitle,
}: {
  impact: PlaceDeletionImpact;
  parentTitle: string;
}) {
  const t = useTranslations("geography.removePlace");
  const { placeCount, npcCount, deityCount } = impact;
  return (
    <>
      {placeCount + npcCount + deityCount === 0 && <p>{t("noImpact")}</p>}
      {placeCount > 0 && (
        <p>{t("placesImpact", { count: placeCount, parentTitle })}</p>
      )}
      {npcCount > 0 && <p>{t("npcsImpact", { count: npcCount })}</p>}
      {deityCount > 0 && <p>{t("deitiesImpact", { count: deityCount })}</p>}
    </>
  );
}
