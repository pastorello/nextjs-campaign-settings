import SceneCreature from "@/app/lib/definitions/interfaces/campaign/SceneCreature";
import {
  type ChallengeRating,
  isChallengeRating,
} from "@/app/lib/config/dnd5e/challengeRatings";
import followChallengeRating from "@/app/lib/utils/dnd5e/followChallengeRating";

/** A select's "none" entry: no link. */
export const NONE = 0;

/** A creature row as the form edits it: text as typed, links as ids or `NONE`. */
export interface SceneCreatureDraft {
  name: string;
  level: string;
  xpEach: string;
  challengeRating: ChallengeRating | "";
  statsUrl: string;
  quantity: string;
  note: string;
  npcId: number;
  dhAdversaryId: number;
}

const text = (value: number | null | undefined) =>
  value === null || value === undefined ? "" : String(value);
const numberOrNull = (value: string) =>
  value.trim() === "" ? null : Number(value);
const idOrNull = (id: number) => (id === NONE ? null : id);

export function toSceneCreatureDraft(
  creature: SceneCreature | undefined
): SceneCreatureDraft {
  return {
    name: creature?.name ?? "",
    level: text(creature?.level),
    xpEach: text(creature?.xpEach),
    challengeRating: creature?.challengeRating ?? "",
    statsUrl: creature?.statsUrl ?? "",
    quantity: String(creature?.quantity ?? 1),
    note: creature?.note ?? "",
    npcId: creature?.npcId ?? NONE,
    dhAdversaryId: creature?.dhAdversaryId ?? NONE,
  };
}

/** SPEC-031: the CR fills the XP while it is blank or still the old CR's. */
export function chooseChallengeRating(
  draft: SceneCreatureDraft,
  value: string
): SceneCreatureDraft {
  const next = isChallengeRating(value) ? value : "";
  return {
    ...draft,
    challengeRating: next,
    xpEach: followChallengeRating(draft.xpEach, draft.challengeRating, next),
  };
}

/** Picking an adversary names a still-unnamed row after it. */
export function chooseAdversary(
  draft: SceneCreatureDraft,
  id: number,
  label: string | undefined
): SceneCreatureDraft {
  const name =
    label !== undefined && draft.name.trim() === "" ? label : draft.name;
  return { ...draft, dhAdversaryId: id, name };
}

/** The fields a save writes; each system its own (SPEC-030 §9 decision 2). */
export function sceneCreatureFields(
  draft: SceneCreatureDraft,
  isDaggerheart: boolean
): Partial<SceneCreature> {
  return {
    name: draft.name,
    ...(isDaggerheart
      ? { dhAdversaryId: idOrNull(draft.dhAdversaryId) }
      : {
          level: numberOrNull(draft.level),
          xpEach: numberOrNull(draft.xpEach),
          challengeRating:
            draft.challengeRating === "" ? null : draft.challengeRating,
        }),
    statsUrl: draft.statsUrl,
    quantity: Number(draft.quantity),
    note: draft.note.trim() === "" ? null : draft.note,
    npcId: idOrNull(draft.npcId),
  };
}
