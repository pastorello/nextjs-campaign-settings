"use client";

import { useTranslations } from "next-intl";

import sceneCreatureMeta from "@/app/lib/config/campaigns/sceneCreatureMeta";
import SceneCreatureMetaField from "@/app/lib/definitions/enums/campaign/SceneCreatureMetaField";
import { ResolvedOption } from "@/app/lib/definitions/types/SelectOption";
import TextInput from "@/app/features/records/forms/inputs/TextInput";
import Select from "@/app/features/records/forms/inputs/Select";

import {
  NONE,
  chooseAdversary,
  chooseChallengeRating,
  type SceneCreatureDraft,
} from "./sceneCreatureDraft";

interface SceneCreatureRulesFieldsProps {
  draft: SceneCreatureDraft;
  onChange: (draft: SceneCreatureDraft) => void;
  isDaggerheart: boolean;
  adversaryOptions: ResolvedOption<number>[];
}

const label = (field: SceneCreatureMetaField) =>
  sceneCreatureMeta[field].labelKey;

/**
 * What a creature row is priced from: its adversary under Daggerheart,
 * its challenge rating, level and XP under 5e.
 */
export default function SceneCreatureRulesFields({
  draft,
  onChange,
  isDaggerheart,
  adversaryOptions,
}: SceneCreatureRulesFieldsProps) {
  const t = useTranslations();

  if (isDaggerheart) {
    return (
      <Select
        label={t(label(SceneCreatureMetaField.dhAdversaryId))}
        value={draft.dhAdversaryId}
        options={[
          {
            value: NONE,
            label: t("sceneCreature.fields.dhAdversaryId.noneOption"),
          },
          ...adversaryOptions,
        ]}
        onChange={(value) => {
          const id = Number(value);
          const picked = adversaryOptions.find((option) => option.value === id);
          onChange(chooseAdversary(draft, id, picked?.label));
        }}
      />
    );
  }

  const challengeRatingMeta =
    sceneCreatureMeta[SceneCreatureMetaField.challengeRating];
  return (
    <>
      <Select
        label={t(challengeRatingMeta.labelKey)}
        value={draft.challengeRating}
        options={[
          {
            value: "",
            label: t("sceneCreature.fields.challengeRating.noneOption"),
          },
          ...challengeRatingMeta.options.map((option) => ({
            value: option.value,
            label: t(option.labelKey),
          })),
        ]}
        onChange={(value) =>
          onChange(chooseChallengeRating(draft, String(value)))
        }
      />
      <TextInput
        label={t(label(SceneCreatureMetaField.level))}
        value={draft.level}
        onChange={(value) => onChange({ ...draft, level: String(value) })}
      />
      <TextInput
        label={t(label(SceneCreatureMetaField.xpEach))}
        value={draft.xpEach}
        onChange={(value) => onChange({ ...draft, xpEach: String(value) })}
      />
    </>
  );
}
