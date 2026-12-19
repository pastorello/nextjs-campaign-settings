"use client";

import { FormEvent, useState } from "react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import useMutationSubmit from "@/app/lib/hooks/useMutationSubmit";
import updateAdventure from "@/app/lib/data/campaigns/updateAdventure";
import adventureMeta from "@/app/lib/config/campaigns/adventureMeta";
import AdventureMetaField from "@/app/lib/definitions/enums/campaign/AdventureMetaField";
import Adventure from "@/app/lib/definitions/interfaces/campaign/Adventure";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import { FormActions } from "@/app/components/forms/FormActions";
import TextInput from "@/app/features/records/forms/inputs/TextInput";
import RichTextInput from "@/app/features/records/forms/inputs/RichTextInput";
import FormErrorSummary from "@/app/features/records/forms/FormErrorSummary";

import {
  adventureInfoFields,
  toAdventureInfoDraft,
} from "./adventureInfoDraft";
import AdventureTargetFields from "./AdventureTargetFields";

interface AdventureInfoFormProps {
  adventure: Adventure;
  /** SPEC-030: Daggerheart has no XP or silver, and a gold target. */
  rulesSystem?: GameSystem;
  onCancel: () => void;
  onSaved: () => void;
}

/**
 * Edits an adventure's own fields (SPEC-013 §5.3, T8) — everything the
 * ladder-level `AdventureForm` deliberately leaves out: synopsis and the
 * four budget targets, plus title and target level. `position` and
 * `status` stay `AdventureLadder`'s business (reorder buttons, inline
 * status Select) and are not part of this form, the same split
 * `CampaignHeader`/`CampaignForm` use. `currencyTarget` is entered and
 * displayed in the adventure's own `currencyUnit` and converted to stored
 * silver at the submit boundary (§6, "Currency: one stored unit, two
 * displayed") — changing the unit here does not rewrite the stored value,
 * it only changes which conversion the next read applies.
 */
export default function AdventureInfoForm({
  adventure,
  rulesSystem = "dnd5e",
  onCancel,
  onSaved,
}: AdventureInfoFormProps) {
  const t = useTranslations();
  const router = useRouter();
  const [draft, setDraft] = useState(() => toAdventureInfoDraft(adventure));
  const isDaggerheart = rulesSystem === "daggerheart";
  const { errors, isSaving, submit } = useMutationSubmit();
  const label = (field: AdventureMetaField) => t(adventureMeta[field].labelKey);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = {
      id: adventure.id,
      ...adventureInfoFields(draft, isDaggerheart),
    } as Adventure;

    const saved = await submit(() => updateAdventure(payload));
    if (!saved) return;
    router.refresh();
    onSaved();
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className="max-w-md space-y-4"
    >
      <FormErrorSummary errors={errors} meta={adventureMeta} />
      <TextInput
        label={label(AdventureMetaField.title)}
        value={draft.title}
        onChange={(value) => setDraft({ ...draft, title: String(value) })}
      />
      <TextInput
        label={label(AdventureMetaField.targetLevel)}
        value={draft.targetLevel}
        onChange={(value) => setDraft({ ...draft, targetLevel: String(value) })}
      />
      <RichTextInput
        label={label(AdventureMetaField.synopsis)}
        value={draft.synopsis}
        onChange={(value) => setDraft({ ...draft, synopsis: String(value) })}
      />
      <AdventureTargetFields
        draft={draft}
        onChange={setDraft}
        isDaggerheart={isDaggerheart}
      />
      <FormActions
        submitLabel={t("adventure.form.editButton")}
        cancelLabel={t("common.form.cancel")}
        onCancel={onCancel}
        isPending={isSaving}
      />
    </form>
  );
}
