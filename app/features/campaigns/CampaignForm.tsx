"use client";

import { FormActions } from "@/app/components/forms/FormActions";
import { FormEvent, useState } from "react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import useMutationSubmit from "@/app/lib/hooks/useMutationSubmit";
import createCampaign from "@/app/lib/data/campaigns/createCampaign";
import updateCampaign from "@/app/lib/data/campaigns/updateCampaign";
import campaignMeta from "@/app/lib/config/campaigns/campaignMeta";
import CampaignMetaField from "@/app/lib/definitions/enums/campaign/CampaignMetaField";
import Campaign from "@/app/lib/definitions/interfaces/campaign/Campaign";
import GameSystem, { isGameSystem } from "@/app/lib/definitions/GameSystem";
import useGameSystem from "@/app/lib/hooks/useGameSystem";
import resolveOptions from "@/app/lib/utils/data/resolveOptions";
import { dashboardPath } from "@/i18n/dashboardPath";
import Select from "@/app/features/records/forms/inputs/Select";
import TextInput from "@/app/features/records/forms/inputs/TextInput";
import RichTextInput from "@/app/features/records/forms/inputs/RichTextInput";
import FormErrorSummary from "@/app/features/records/forms/FormErrorSummary";

interface CampaignFormProps {
  campaign?: Campaign | undefined;
  onCancel?: (() => void) | undefined;
  onSaved?: (() => void) | undefined;
}

/**
 * A campaign: created from the list page (SPEC-013 §5.1, SPEC-032 §5.3),
 * edited afterwards from `CampaignHeader`. Outside the metadata layer
 * (ADR-0011) — a hand-rolled form, the same shape `CreateWorldForm` already
 * uses for SPEC-004's other single-record "root" entity, rather than
 * `EntityForm`/`usePageManager`, which resolve fields through `PageType` and
 * `campaign` never registers for one. Field labels still come from
 * `campaignMeta`, per the ADR's "shared either way."
 */
export default function CampaignForm({
  campaign,
  onCancel,
  onSaved,
}: CampaignFormProps) {
  // Global, not namespaced: `campaignMeta`'s `labelKey`s are full paths
  // (ADR-0007), the same resolution `InputComponent`/`FormErrorSummary` use.
  const t = useTranslations();
  const isEditMode = campaign !== undefined;

  const [draft, setDraft] = useState({
    title: campaign?.title ?? "",
    synopsis: campaign?.synopsis ?? "",
    partySize: String(
      campaign?.partySize ??
        campaignMeta[CampaignMetaField.partySize].defaultValue
    ),
  });
  const label = (field: CampaignMetaField) => t(campaignMeta[field].labelKey);
  // SPEC-018 T3: asked on create only, preselected from the route. A
  // campaign never switches systems, so edit mode neither shows nor sends it.
  const routeSystem = useGameSystem();
  const [system, setSystem] = useState<GameSystem>(routeSystem);
  const { errors, isSaving, save } = useSaveCampaign(campaign, onSaved);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await save(
      {
        title: draft.title,
        synopsis: draft.synopsis.trim() === "" ? null : draft.synopsis,
        partySize: Number(draft.partySize),
      },
      system
    );
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className="max-w-md space-y-4"
    >
      <FormErrorSummary errors={errors} meta={campaignMeta} />
      <TextInput
        label={label(CampaignMetaField.title)}
        value={draft.title}
        onChange={(value) => setDraft({ ...draft, title: String(value) })}
      />
      <RichTextInput
        label={label(CampaignMetaField.synopsis)}
        value={draft.synopsis}
        onChange={(value) => setDraft({ ...draft, synopsis: String(value) })}
      />
      <TextInput
        label={label(CampaignMetaField.partySize)}
        value={draft.partySize}
        onChange={(value) => setDraft({ ...draft, partySize: String(value) })}
      />
      {!isEditMode && (
        <Select
          label={label(CampaignMetaField.system)}
          value={system}
          options={resolveOptions(
            campaignMeta[CampaignMetaField.system].options,
            t
          )}
          onChange={(value) => {
            if (isGameSystem(value)) setSystem(value);
          }}
        />
      )}
      <FormActions
        submitLabel={t(
          isEditMode ? "campaign.form.editButton" : "campaign.form.createButton"
        )}
        cancelLabel={t("common.form.cancel")}
        onCancel={onCancel}
        isPending={isSaving}
      />
    </form>
  );
}

type CampaignFields = Pick<Campaign, "title" | "synopsis" | "partySize">;

/**
 * Saves the campaign. A new one opens on its own page, under its own
 * system's URL (SPEC-032 §5.3); an edit refreshes the page it was made on.
 */
function useSaveCampaign(
  campaign: Campaign | undefined,
  onSaved: (() => void) | undefined
) {
  const router = useRouter();
  const { errors, isSaving, submit } = useMutationSubmit();

  async function save(fields: CampaignFields, system: GameSystem) {
    let createdId: number | undefined;
    const saved = await submit(async () => {
      if (campaign) return updateCampaign({ ...fields, id: campaign.id });
      const result = await createCampaign({ ...fields, id: 0, system });
      if (result.ok) createdId = result.id;
      return result;
    });
    if (!saved) return;

    if (createdId !== undefined) {
      router.push(dashboardPath(system, `/campaign/${createdId}`));
    } else {
      router.refresh();
    }
    onSaved?.();
  }

  return { errors, isSaving, save };
}
