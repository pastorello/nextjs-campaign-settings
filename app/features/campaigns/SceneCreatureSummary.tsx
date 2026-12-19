"use client";

import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import setSceneCreatureAwarded from "@/app/lib/data/campaigns/setSceneCreatureAwarded";
import { SceneCreatureWithAdversary } from "@/app/lib/data/campaigns/fetchAdventureWithScenes";
import { rowBattlePoints } from "@/app/lib/utils/daggerheart/battlePoints";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import useGameSystem from "@/app/lib/hooks/useGameSystem";
import useEncounterAdjustments from "@/app/lib/hooks/useEncounterAdjustments";
import recordHref from "@/app/lib/utils/search/recordHref";

import CheckOffControl from "./CheckOffControl";
import CreatureCountControls from "./CreatureCountControls";

interface SceneCreatureSummaryProps {
  creature: SceneCreatureWithAdversary;
  rulesSystem: GameSystem;
  /** The linked NPC's name, when the row links one. */
  npcName?: string | undefined;
  partySize: number;
  isFight: boolean;
}

/**
 * One creature row as read: XP total and "Assegnati" under 5e, Battle
 * Points under Daggerheart, the fight's count controls, and its links.
 */
export default function SceneCreatureSummary({
  creature,
  rulesSystem,
  npcName,
  partySize,
  isFight,
}: SceneCreatureSummaryProps) {
  const t = useTranslations();
  const adjustments = useEncounterAdjustments();
  const isDaggerheart = rulesSystem === "daggerheart";
  const countedQuantity =
    adjustments?.counted(creature).quantity ?? creature.quantity;

  return (
    <div className="grow basis-48">
      <span className="font-medium">{creature.name}</span>
      <span className="ml-2 text-ink-muted">×{creature.quantity}</span>
      {!isDaggerheart && creature.challengeRating && (
        <span className="ml-2 whitespace-nowrap text-ink-muted">
          {t("sceneCreature.list.challengeRating")} {creature.challengeRating}
        </span>
      )}
      {isDaggerheart ? (
        <span className="ml-2 text-ink-muted">
          {t("sceneCreature.list.battlePoints")}:{" "}
          {rowBattlePoints(
            { ...creature, quantity: countedQuantity },
            adjustments?.partySize ?? partySize
          ) ?? t("sceneCreature.list.unpriced")}
        </span>
      ) : (
        <>
          <span className="ml-2 text-ink-muted">
            {t("sceneCreature.list.xpTotal")}:{" "}
            {creature.xpEach === null
              ? "—"
              : creature.xpEach * creature.quantity}
          </span>
          <div className="mt-1 max-w-[120px]">
            <CheckOffControl
              label={t("sceneCreature.checkOff.label")}
              checked={creature.awarded}
              onToggle={(next) => setSceneCreatureAwarded(creature.id, next)}
              errorMessage={t("common.checkOff.failed")}
            />
          </div>
        </>
      )}
      {isFight && adjustments !== null && (
        <CreatureCountControls creature={creature} adjustments={adjustments} />
      )}
      <CreatureLinks creature={creature} npcName={npcName} />
    </div>
  );
}

function CreatureLinks({
  creature,
  npcName,
}: Pick<SceneCreatureSummaryProps, "creature" | "npcName">) {
  const t = useTranslations("sceneCreature.list");
  // The dashboard the page is under, which an NPC's page link stays in.
  const dashboardSystem = useGameSystem();
  if (!creature.statsUrl && creature.npcId === null) return null;
  const name = npcName ?? creature.name;

  return (
    <div className="mt-1 flex flex-wrap gap-3">
      {creature.statsUrl && (
        <a
          href={creature.statsUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t("statsLinkLabel", { name: creature.name })}
          className="text-accent hover:underline"
        >
          {t("statsLink")}
        </a>
      )}
      {creature.npcId !== null && (
        <Link
          href={recordHref(dashboardSystem, "npc", {
            id: creature.npcId,
            name,
          })}
          aria-label={t("npcLinkLabel", { name })}
          className="text-accent hover:underline"
        >
          {t("npcLink")}
        </Link>
      )}
    </div>
  );
}
