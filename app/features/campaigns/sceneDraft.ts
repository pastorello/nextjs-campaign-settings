import sceneMeta from "@/app/lib/config/campaigns/sceneMeta";
import SceneMetaField from "@/app/lib/definitions/enums/campaign/SceneMetaField";
import SceneKind from "@/app/lib/definitions/enums/campaign/SceneKind";
import Scene from "@/app/lib/definitions/interfaces/campaign/Scene";
import type DhBattleAdjustment from "@/app/lib/definitions/enums/daggerheart/DhBattleAdjustment";
import { knownAdjustments } from "@/app/lib/utils/daggerheart/battlePoints";

/** A select's "none" entry: no place. */
export const NONE = 0;

/** A scene as the form edits it: text as typed, the place as an id or `NONE`. */
export interface SceneDraft {
  kind: SceneKind;
  title: string;
  description: string;
  xpAward: string;
  grantsHeroPoint: boolean;
  zoneId: number;
  milestone: boolean;
  battleAdjustments: DhBattleAdjustment[];
}

export function toSceneDraft(scene: Scene | undefined): SceneDraft {
  return {
    kind: scene?.kind ?? sceneMeta[SceneMetaField.kind].defaultValue,
    title: scene?.title ?? "",
    description: scene?.description ?? "",
    xpAward: scene?.xpAward == null ? "" : String(scene.xpAward),
    grantsHeroPoint: scene?.grantsHeroPoint ?? false,
    zoneId: scene?.zoneId ?? NONE,
    milestone: scene?.milestone ?? false,
    battleAdjustments: knownAdjustments(scene?.battleAdjustments ?? []),
  };
}

/** Ticks or unticks one Battle Point adjustment. */
export function toggleAdjustment(
  draft: SceneDraft,
  adjustment: DhBattleAdjustment,
  isOn: boolean
): SceneDraft {
  const current = draft.battleAdjustments;
  return {
    ...draft,
    battleAdjustments: knownAdjustments(
      isOn
        ? [...current, adjustment]
        : current.filter((key) => key !== adjustment)
    ),
  };
}

/** The fields a save writes; each system its own (SPEC-030 §9 decision 2). */
export function sceneFields(
  draft: SceneDraft,
  isDaggerheart: boolean
): Partial<Scene> {
  return {
    kind: draft.kind,
    title: draft.title,
    description: draft.description.trim() === "" ? null : draft.description,
    ...(isDaggerheart
      ? {
          milestone: draft.milestone,
          // Only a fight is budgeted (SPEC-030 T3): a scene changed away
          // from a fight sheds its ticks rather than hiding them.
          battleAdjustments:
            draft.kind === SceneKind.Fight ? draft.battleAdjustments : [],
        }
      : {
          xpAward: draft.xpAward.trim() === "" ? null : Number(draft.xpAward),
          grantsHeroPoint: draft.grantsHeroPoint,
        }),
    zoneId: draft.zoneId === NONE ? null : draft.zoneId,
  };
}
