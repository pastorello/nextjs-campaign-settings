"use client";

import { useTranslations } from "next-intl";

import sceneMeta from "@/app/lib/config/campaigns/sceneMeta";
import SceneMetaField from "@/app/lib/definitions/enums/campaign/SceneMetaField";
import SceneKind from "@/app/lib/definitions/enums/campaign/SceneKind";
import { dhBattleAdjustments } from "@/app/lib/config/daggerheart/dhBattlePoints";
import TextInput from "@/app/features/records/forms/inputs/TextInput";
import CheckboxInput from "@/app/features/records/forms/inputs/CheckboxInput";

import { toggleAdjustment, type SceneDraft } from "./sceneDraft";

interface SceneRulesFieldsProps {
  draft: SceneDraft;
  onChange: (draft: SceneDraft) => void;
  isDaggerheart: boolean;
}

const label = (field: SceneMetaField) => sceneMeta[field].labelKey;

/**
 * What a scene awards: a milestone and, for a fight, its Battle Point
 * adjustments under Daggerheart; XP and a hero point under 5e.
 */
export default function SceneRulesFields({
  draft,
  onChange,
  isDaggerheart,
}: SceneRulesFieldsProps) {
  const t = useTranslations();

  if (!isDaggerheart) {
    return (
      <>
        <TextInput
          label={t(label(SceneMetaField.xpAward))}
          value={draft.xpAward}
          onChange={(value) => onChange({ ...draft, xpAward: String(value) })}
        />
        <CheckboxInput
          label={t(label(SceneMetaField.grantsHeroPoint))}
          value={draft.grantsHeroPoint}
          onChange={(value) =>
            onChange({ ...draft, grantsHeroPoint: value === true })
          }
        />
      </>
    );
  }

  return (
    <>
      <CheckboxInput
        label={t(label(SceneMetaField.milestone))}
        value={draft.milestone}
        onChange={(value) => onChange({ ...draft, milestone: value === true })}
      />
      {draft.kind === SceneKind.Fight && (
        <fieldset className="space-y-1">
          <legend className="mb-1 text-sm font-medium">
            {t(label(SceneMetaField.battleAdjustments))}
          </legend>
          {dhBattleAdjustments.map((option) => (
            <CheckboxInput
              key={option.value}
              label={t(option.labelKey)}
              value={draft.battleAdjustments.includes(option.value)}
              onChange={(value) =>
                onChange(toggleAdjustment(draft, option.value, value === true))
              }
            />
          ))}
        </fieldset>
      )}
    </>
  );
}
