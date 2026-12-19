"use client";

import { useTranslations } from "next-intl";

import reorderSceneCreatures from "@/app/lib/data/campaigns/reorderSceneCreatures";
import deleteSceneCreatureById from "@/app/lib/data/campaigns/deleteSceneCreatureById";
import { SceneCreatureWithAdversary } from "@/app/lib/data/campaigns/fetchAdventureWithScenes";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import { ResolvedOption } from "@/app/lib/definitions/types/SelectOption";
import OrderedRowList from "@/app/features/records/list/OrderedRowList";
import RowActions from "@/app/features/records/list/RowActions";

import SceneCreatureForm from "./SceneCreatureForm";
import SceneCreatureSummary from "./SceneCreatureSummary";

interface SceneCreatureListProps {
  /** SPEC-030: Daggerheart prices rows in Battle Points, not XP. */
  rulesSystem?: GameSystem;
  sceneId: number;
  creatures: SceneCreatureWithAdversary[];
  npcOptions: ResolvedOption<number>[];
  adversaryOptions?: ResolvedOption<number>[];
  partySize?: number;
  /**
   * SPEC-031: a fight's rows can be counted out, or counted more or fewer
   * times, on the fly — inside `EncounterAdjustmentsProvider` only.
   */
  isFight?: boolean;
}

/**
 * A scene's creature rows, in position order (SPEC-013 §5, T8). The XP
 * total is derived at render time as `xpEach * quantity`, never stored
 * (`SceneCreature`'s own comment). `awarded` is deliberately not shown
 * here — the check-off control is T9's. Outside the metadata layer
 * (ADR-0011), same shape as `AdventureLadder`.
 *
 * Under Daggerheart (SPEC-030 T3) a row shows its Battle Points instead, and
 * no check-off: its only effect is the XP found, which Daggerheart has none
 * of.
 *
 * SPEC-031: a 5e row shows its challenge rating; any row shows its
 * statistics link, opening in a new tab, and a row linked to an NPC links
 * to the NPC's page. The link is validated `http`/`https` on write and
 * rendered as a plain `href`, never as markup.
 *
 * In a fight, each row also has Exclude/Include and − / + on the count the
 * difficulty reads (SPEC-031 §5.C.9): browser-only, never the stored
 * quantity, which the row's XP total keeps showing. Battle Points read the
 * counted quantity and the page's party size.
 */
export default function SceneCreatureList({
  rulesSystem = "dnd5e",
  sceneId,
  creatures,
  npcOptions,
  adversaryOptions = [],
  partySize = 4,
  isFight = false,
}: SceneCreatureListProps) {
  const t = useTranslations("sceneCreature.list");
  const npcName = (npcId: number | null) =>
    npcOptions.find((option) => option.value === npcId)?.label;

  return (
    <OrderedRowList<SceneCreatureWithAdversary>
      variant="nested"
      title={t("title")}
      addLabel={t("addButton")}
      emptyMessage={t("emptyMessage")}
      items={creatures}
      reorder={(ids) => reorderSceneCreatures(sceneId, ids)}
      moveLabels={({ name }) => ({
        moveUpLabel: t("moveUp", { name }),
        moveDownLabel: t("moveDown", { name }),
      })}
      deleteItem={(creature) => deleteSceneCreatureById(creature.id)}
      nameOf={(creature) => creature.name}
      renderForm={(creature, onDone) => (
        <SceneCreatureForm
          sceneId={sceneId}
          nextPosition={creature?.position ?? creatures.length + 1}
          npcOptions={npcOptions}
          rulesSystem={rulesSystem}
          adversaryOptions={adversaryOptions}
          creature={creature}
          onCancel={onDone}
          onSaved={onDone}
        />
      )}
      renderItem={(creature, actions) => (
        <>
          <SceneCreatureSummary
            creature={creature}
            rulesSystem={rulesSystem}
            npcName={npcName(creature.npcId)}
            partySize={partySize}
            isFight={isFight}
          />
          <RowActions {...actions} />
        </>
      )}
    />
  );
}
