"use client";

import { FormEvent, useState } from "react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import campaignMeta from "@/app/lib/config/campaigns/campaignMeta";
import CampaignMetaField from "@/app/lib/definitions/enums/campaign/CampaignMetaField";
import updateCampaignNotes from "@/app/lib/data/campaigns/updateCampaignNotes";
import useMutationSubmit from "@/app/lib/hooks/useMutationSubmit";
import renderRichText from "@/app/lib/utils/data/renderRichText";
import BaseButton from "@/app/ui/buttons/BaseButton";
import ButtonSize from "@/app/ui/buttons/BaseButton/ButtonSize";
import ButtonState from "@/app/ui/buttons/BaseButton/ButtonState";
import ButtonVariant from "@/app/ui/buttons/BaseButton/ButtonVariant";
import EmptyState from "@/app/ui/components/EmptyState";
import Card from "@/app/ui/containers/Card";
import BespokeFormErrorSummary from "@/app/ui/forms/BespokeFormErrorSummary";
import RichTextInput from "@/app/ui/forms/inputs/RichTextInput";

interface CampaignNotesProps {
  campaignId: number;
  /** Formatted text (ADR-0016); `null` = no notes yet. */
  notes: string | null;
}

/**
 * The campaign's own notes (SPEC-039 §5.1, T2): the DM's scratchpad on the
 * campaign page's "Note" tab. Read-only with "Modifica", which swaps the
 * view for the rich-text editor in place, with Salva/Annulla — not a field
 * of the campaign form. With no notes, SPEC-037's empty state, its action
 * the same "Modifica". The campaign page is the DM's alone, so players
 * never reach it. Outside the metadata layer (ADR-0011); the label and the
 * validator are `campaignMeta.notes`'s.
 */
export default function CampaignNotes({
  campaignId,
  notes,
}: CampaignNotesProps) {
  const t = useTranslations();
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(notes ?? "");
  const { errors, isSaving, submit } = useMutationSubmit();
  const label = t(campaignMeta[CampaignMetaField.notes].labelKey ?? "");

  function startEditing() {
    setDraft(notes ?? "");
    setIsEditing(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const saved = await submit(() =>
      updateCampaignNotes({
        campaignId,
        notes: draft.trim() === "" ? null : draft,
      })
    );
    if (!saved) return;
    router.refresh();
    setIsEditing(false);
  }

  if (isEditing) {
    return (
      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-4"
        data-testid="campaign-notes-form"
      >
        <BespokeFormErrorSummary errors={errors} meta={campaignMeta} />
        <RichTextInput
          label={label}
          value={draft}
          onChange={(value) => setDraft(String(value))}
        />
        <div className="flex justify-end gap-2">
          <BaseButton
            buttonState={isSaving ? ButtonState.Loading : ButtonState.Default}
          >
            {t("common.form.save")}
          </BaseButton>
          <BaseButton
            onClick={() => setIsEditing(false)}
            variant={ButtonVariant.secondary}
            buttonState={isSaving ? ButtonState.Disabled : ButtonState.Default}
          >
            {t("common.form.cancel")}
          </BaseButton>
        </div>
      </form>
    );
  }

  const editButton = (
    <BaseButton
      onClick={startEditing}
      size={ButtonSize.small}
      variant={ButtonVariant.secondary}
    >
      {t("common.table.edit")}
    </BaseButton>
  );

  if (notes === null || notes.trim() === "") {
    return (
      <EmptyState
        title={t("campaign.notes.emptyTitle")}
        description={t("campaign.notes.emptyDescription")}
        action={editButton}
      />
    );
  }

  return (
    <Card className="flex flex-col gap-3" data-testid="campaign-notes">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-xl font-bold text-ink">{label}</h2>
        {editButton}
      </div>
      <div className="text-ink">{renderRichText(notes)}</div>
    </Card>
  );
}
