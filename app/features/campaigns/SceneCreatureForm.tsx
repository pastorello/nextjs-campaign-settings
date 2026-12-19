"use client";

import { FormEvent, useState } from "react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import useMutationSubmit from "@/app/lib/hooks/useMutationSubmit";
import createSceneCreature from "@/app/lib/data/campaigns/createSceneCreature";
import updateSceneCreature from "@/app/lib/data/campaigns/updateSceneCreature";
import sceneCreatureMeta from "@/app/lib/config/campaigns/sceneCreatureMeta";
import SceneCreatureMetaField from "@/app/lib/definitions/enums/campaign/SceneCreatureMetaField";
import SceneCreature from "@/app/lib/definitions/interfaces/campaign/SceneCreature";
import { ResolvedOption } from "@/app/lib/definitions/types/SelectOption";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import { FormActions } from "@/app/components/forms/FormActions";
import TextInput from "@/app/features/records/forms/inputs/TextInput";
import Select from "@/app/features/records/forms/inputs/Select";
import FormErrorSummary from "@/app/features/records/forms/FormErrorSummary";

import {
  NONE,
  sceneCreatureFields,
  toSceneCreatureDraft,
  type SceneCreatureDraft,
} from "./sceneCreatureDraft";
import SceneCreatureRulesFields from "./SceneCreatureRulesFields";

type TextField = keyof Pick<
  SceneCreatureDraft,
  "quantity" | "statsUrl" | "note"
>;
const TEXT_FIELDS: TextField[] = ["quantity", "statsUrl", "note"];

interface SceneCreatureFormProps {
  /** SPEC-030 T3: Daggerheart links an adversary instead of level and XP. */
  rulesSystem?: GameSystem;
  adversaryOptions?: ResolvedOption<number>[];
  sceneId: number;
  nextPosition: number;
  npcOptions: ResolvedOption<number>[];
  creature?: SceneCreature | undefined;
  onCancel: () => void;
  onSaved: () => void;
}

/**
 * Adds or edits a creature row on a scene (SPEC-013 §5, T8). `npcId` is a
 * plain nullable FK Select, like `SceneForm`'s `zoneId` — no cross-field
 * invariant to resolve, so `NONE` (0) stands in for "not linked" the same
 * way `AssignLocationModal` uses a sentinel for "no landmark".
 *
 * Under Daggerheart the adversary takes level's and XP's place, through the
 * same sentinel; picking one names a still-unnamed row after it.
 *
 * SPEC-031: a 5e row's challenge rating fills its XP while the XP is blank
 * or still the previous CR's (`followChallengeRating`); a typed XP wins.
 * Every row, under either system, takes a statistics link.
 */
export default function SceneCreatureForm({
  rulesSystem = "dnd5e",
  adversaryOptions = [],
  sceneId,
  nextPosition,
  npcOptions,
  creature,
  onCancel,
  onSaved,
}: SceneCreatureFormProps) {
  const t = useTranslations();
  const router = useRouter();
  const [draft, setDraft] = useState(() => toSceneCreatureDraft(creature));
  const isDaggerheart = rulesSystem === "daggerheart";
  const { errors, isSaving, submit } = useMutationSubmit();
  const label = (field: SceneCreatureMetaField) =>
    t(sceneCreatureMeta[field].labelKey);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = {
      ...(creature ? { id: creature.id } : { sceneId }),
      position: creature?.position ?? nextPosition,
      ...sceneCreatureFields(draft, isDaggerheart),
    } as SceneCreature;

    const saved = await submit(() =>
      creature ? updateSceneCreature(payload) : createSceneCreature(payload)
    );
    if (!saved) return;
    router.refresh();
    onSaved();
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
      <FormErrorSummary errors={errors} meta={sceneCreatureMeta} />
      <TextInput
        label={label(SceneCreatureMetaField.name)}
        value={draft.name}
        onChange={(value) => setDraft({ ...draft, name: String(value) })}
      />
      <SceneCreatureRulesFields
        draft={draft}
        onChange={setDraft}
        isDaggerheart={isDaggerheart}
        adversaryOptions={adversaryOptions}
      />
      {TEXT_FIELDS.map((field) => (
        <TextInput
          key={field}
          label={label(SceneCreatureMetaField[field])}
          value={draft[field]}
          onChange={(value) => setDraft({ ...draft, [field]: String(value) })}
        />
      ))}
      <Select
        label={label(SceneCreatureMetaField.npcId)}
        value={draft.npcId}
        options={[
          { value: NONE, label: t("sceneCreature.fields.npcId.noneOption") },
          ...npcOptions,
        ]}
        onChange={(value) => setDraft({ ...draft, npcId: Number(value) })}
      />
      <FormActions
        submitLabel={t(
          creature
            ? "sceneCreature.form.editButton"
            : "sceneCreature.form.createButton"
        )}
        cancelLabel={t("common.form.cancel")}
        onCancel={onCancel}
        isPending={isSaving}
      />
    </form>
  );
}
