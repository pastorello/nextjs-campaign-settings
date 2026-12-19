"use client";

import { FormEvent, useState } from "react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import useMutationSubmit from "@/app/lib/hooks/useMutationSubmit";
import createScene from "@/app/lib/data/campaigns/createScene";
import updateScene from "@/app/lib/data/campaigns/updateScene";
import sceneMeta from "@/app/lib/config/campaigns/sceneMeta";
import sceneKinds from "@/app/lib/config/campaigns/scene-kinds";
import SceneMetaField from "@/app/lib/definitions/enums/campaign/SceneMetaField";
import SceneKind from "@/app/lib/definitions/enums/campaign/SceneKind";
import Scene from "@/app/lib/definitions/interfaces/campaign/Scene";
import { ResolvedOption } from "@/app/lib/definitions/types/SelectOption";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import resolveOptions from "@/app/lib/utils/data/resolveOptions";
import { FormActions } from "@/app/components/forms/FormActions";
import TextInput from "@/app/features/records/forms/inputs/TextInput";
import RichTextInput from "@/app/features/records/forms/inputs/RichTextInput";
import Select from "@/app/features/records/forms/inputs/Select";
import FormErrorSummary from "@/app/features/records/forms/FormErrorSummary";

import { NONE, sceneFields, toSceneDraft } from "./sceneDraft";
import SceneRulesFields from "./SceneRulesFields";

interface SceneFormProps {
  /** SPEC-030: Daggerheart marks milestones instead of XP and hero points. */
  rulesSystem?: GameSystem;
  adventureId: number;
  nextPosition: number;
  zoneOptions: ResolvedOption<number>[];
  scene?: Scene | undefined;
  onCancel: () => void;
  onSaved: () => void;
}

/**
 * Adds or edits a scene on an adventure (SPEC-013 §5, T8) — one kind of the
 * six (`fight`/`explore`/`clue`/`goal`/`dungeon`/`break`), a title, an
 * optional description, an optional XP award, an optional hero-point flag,
 * and an optional place. `zoneId` is a plain nullable FK Select — `sceneMeta`'s
 * own comment notes there is no cross-field invariant to resolve here, unlike
 * `AssignLocationModal`'s zone/POI pair, so it is a normal form field.
 */
export default function SceneForm({
  rulesSystem = "dnd5e",
  adventureId,
  nextPosition,
  zoneOptions,
  scene,
  onCancel,
  onSaved,
}: SceneFormProps) {
  const t = useTranslations();
  const router = useRouter();
  const [draft, setDraft] = useState(() => toSceneDraft(scene));
  const isDaggerheart = rulesSystem === "daggerheart";
  const { errors, isSaving, submit } = useMutationSubmit();
  const label = (field: SceneMetaField) => t(sceneMeta[field].labelKey);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = {
      ...(scene ? { id: scene.id } : { adventureId }),
      position: scene?.position ?? nextPosition,
      ...sceneFields(draft, isDaggerheart),
    } as Scene;

    const saved = await submit(() =>
      scene ? updateScene(payload) : createScene(payload)
    );
    if (!saved) return;
    router.refresh();
    onSaved();
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
      <FormErrorSummary errors={errors} meta={sceneMeta} />
      <Select
        label={label(SceneMetaField.kind)}
        value={draft.kind}
        options={resolveOptions(sceneKinds, t)}
        onChange={(value) => setDraft({ ...draft, kind: value as SceneKind })}
      />
      <TextInput
        label={label(SceneMetaField.title)}
        value={draft.title}
        onChange={(value) => setDraft({ ...draft, title: String(value) })}
      />
      <RichTextInput
        label={label(SceneMetaField.description)}
        value={draft.description}
        onChange={(value) => setDraft({ ...draft, description: String(value) })}
      />
      <SceneRulesFields
        draft={draft}
        onChange={setDraft}
        isDaggerheart={isDaggerheart}
      />
      <Select
        label={label(SceneMetaField.zoneId)}
        value={draft.zoneId}
        options={[
          { value: NONE, label: t("scene.fields.zoneId.noneOption") },
          ...zoneOptions,
        ]}
        onChange={(value) => setDraft({ ...draft, zoneId: Number(value) })}
      />
      <FormActions
        submitLabel={t(
          scene ? "scene.form.editButton" : "scene.form.createButton"
        )}
        cancelLabel={t("common.form.cancel")}
        onCancel={onCancel}
        isPending={isSaving}
      />
    </form>
  );
}
