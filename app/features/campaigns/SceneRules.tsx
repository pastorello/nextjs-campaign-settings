"use client";

import { useTranslations } from "next-intl";

import { SceneWithDetails } from "@/app/lib/data/campaigns/fetchAdventureWithScenes";
import SceneKind from "@/app/lib/definitions/enums/campaign/SceneKind";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import useEncounterAdjustments from "@/app/lib/hooks/useEncounterAdjustments";
import { Button } from "@/app/components/buttons/Button";

import BattlePointsSummary from "./BattlePointsSummary";
import EncounterSummary from "./EncounterSummary";

export interface SceneRulesProps {
  scene: SceneWithDetails;
  rulesSystem: GameSystem;
  partySize: number;
  adventureTier: number;
  targetLevel: number;
}

/**
 * A scene's rules readout: milestone and Battle Points under Daggerheart,
 * XP award and difficulty under 5e, and a reset of the fight's counts.
 * A fight is priced from its counted rows and the page's party size
 * (SPEC-031 §5.C) when `EncounterAdjustmentsProvider` is above it.
 */
export default function SceneRules({
  scene,
  rulesSystem,
  partySize,
  adventureTier,
  targetLevel,
}: SceneRulesProps) {
  const t = useTranslations("scene");
  const adjustments = useEncounterAdjustments();
  const isFight = scene.kind === SceneKind.Fight;
  const pricing = {
    creatures: adjustments?.countedRows(scene.creatures) ?? scene.creatures,
    partySize: adjustments?.partySize ?? partySize,
  };

  return (
    <>
      {rulesSystem === "daggerheart" ? (
        <>
          {scene.milestone && (
            <p className="mt-1 text-sm font-medium text-milestone">
              {t("milestone")}
            </p>
          )}
          {isFight && (
            <BattlePointsSummary
              {...pricing}
              adventureTier={adventureTier}
              adjustments={scene.battleAdjustments ?? []}
            />
          )}
        </>
      ) : (
        <>
          <p className="mt-1 text-sm text-ink-muted">
            {t("fields.xpAward.label")}
            {": "}
            {scene.xpAward === null ? "—" : scene.xpAward}
            {scene.grantsHeroPoint && ` · ${t("fields.grantsHeroPoint.label")}`}
          </p>
          {isFight && (
            <EncounterSummary {...pricing} targetLevel={targetLevel} />
          )}
        </>
      )}
      {adjustments?.isAdjusted(scene.creatures) && (
        <div className="mt-1">
          <Button
            onClick={() =>
              adjustments.resetCreatures(
                scene.creatures.map((creature) => creature.id)
              )
            }
            variant="secondary"
            aria-label={t("encounter.resetLabel", { title: scene.title })}
          >
            {t("encounter.reset")}
          </Button>
        </div>
      )}
    </>
  );
}
