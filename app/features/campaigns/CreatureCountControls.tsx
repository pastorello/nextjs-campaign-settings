"use client";

import { useTranslations } from "next-intl";

import { SceneCreatureWithAdversary } from "@/app/lib/data/campaigns/fetchAdventureWithScenes";
import type { EncounterAdjustmentsApi } from "@/app/lib/hooks/useEncounterAdjustments";
import { Button } from "@/app/components/buttons/Button";

interface CreatureCountControlsProps {
  creature: SceneCreatureWithAdversary;
  adjustments: EncounterAdjustmentsApi;
}

/** A fight row's on-the-fly count: Exclude/Include and − / + (SPEC-031 §5.C.9). */
export default function CreatureCountControls({
  creature,
  adjustments,
}: CreatureCountControlsProps) {
  const t = useTranslations();
  const { excluded, quantity } = adjustments.counted(creature);
  const name = creature.name;

  return (
    <div className="mt-1 flex flex-wrap items-center gap-1">
      <Button
        onClick={() => adjustments.setExcluded(creature, !excluded)}
        variant="secondary"
        aria-label={t(
          excluded
            ? "sceneCreature.adjust.includeLabel"
            : "sceneCreature.adjust.excludeLabel",
          { name }
        )}
      >
        {t(
          excluded
            ? "sceneCreature.adjust.include"
            : "sceneCreature.adjust.exclude"
        )}
      </Button>
      {!excluded && (
        <>
          <Button
            onClick={() =>
              adjustments.setCountedQuantity(creature, quantity - 1)
            }
            variant="secondary"
            aria-label={t("sceneCreature.adjust.decreaseLabel", { name })}
            disabled={quantity <= 1}
          >
            −
          </Button>
          <Button
            onClick={() =>
              adjustments.setCountedQuantity(creature, quantity + 1)
            }
            variant="secondary"
            aria-label={t("sceneCreature.adjust.increaseLabel", { name })}
          >
            +
          </Button>
        </>
      )}
      {excluded ? (
        <span className="text-ornament">
          {t("sceneCreature.adjust.excluded")}
        </span>
      ) : (
        quantity !== creature.quantity && (
          <span className="text-ornament">
            {t("sceneCreature.adjust.counted", {
              counted: quantity,
              stored: creature.quantity,
            })}
          </span>
        )
      )}
    </div>
  );
}
