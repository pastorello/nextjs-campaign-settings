"use client";

import { FormActions } from "@/app/components/forms/FormActions";
import { FormEvent, useState } from "react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import useMutationSubmit from "@/app/lib/hooks/useMutationSubmit";
import createCampaignEvent from "@/app/lib/data/calendar/createCampaignEvent";
import updateCampaignEvent from "@/app/lib/data/calendar/updateCampaignEvent";
import calendarEventMeta from "@/app/lib/config/calendarEvent/calendarEventMeta";
import campaignEventOwnerMeta from "@/app/lib/config/calendarEvent/campaignEventOwnerMeta";
import CampaignEvent from "@/app/lib/definitions/interfaces/calendar/CampaignEvent";
import CampaignEventInput from "@/app/lib/definitions/interfaces/calendar/CampaignEventInput";
import CampaignSceneOption from "@/app/lib/definitions/interfaces/calendar/CampaignSceneOption";
import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import LinkedRow from "@/app/lib/definitions/interfaces/calendar/LinkedRow";
import resolveFieldErrors from "@/app/lib/utils/i18n/resolveFieldErrors";
import FormErrorSummary from "@/app/features/records/forms/FormErrorSummary";
import { draftFromEvent, draftToInput } from "./calendarEventDraft";
import CalendarEventFields from "./CalendarEventFields";
import EventOwnerSelects, { NO_OWNER } from "./EventOwnerSelects";

/** The adventures and scenes an event may name — the campaign's own. */
export interface CampaignEventOwnerOptions {
  adventures: LinkedRow[];
  scenes: CampaignSceneOption[];
}

interface CampaignEventFormProps {
  campaignId: number;
  systems: readonly DateSystem[];
  /** The system the date inputs open in — the one the page shows. */
  displaySystemId: number;
  ownerOptions: CampaignEventOwnerOptions;
  /** The event being edited; absent to create one. */
  event?: CampaignEvent | undefined;
  onCancel: () => void;
  onSaved: () => void;
}

const formMeta = { ...calendarEventMeta, ...campaignEventOwnerMeta };

/**
 * Adds or edits a campaign event (SPEC-014 §5.4, T6): the fields every
 * event has (`CalendarEventFields`), then the adventure and the scene it
 * names (`EventOwnerSelects`).
 *
 * Labels and validators are `calendarEventMeta` / `campaignEventOwnerMeta`'s;
 * the layout is this form's (ADR-0011).
 */
export default function CampaignEventForm({
  campaignId,
  systems,
  displaySystemId,
  ownerOptions,
  event,
  onCancel,
  onSaved,
}: CampaignEventFormProps) {
  const t = useTranslations();
  const router = useRouter();
  const isEditMode = event !== undefined;

  const [draft, setDraft] = useState(() => draftFromEvent(event));
  const [owner, setOwner] = useState({
    adventureId: event?.adventure?.id ?? NO_OWNER,
    sceneId: event?.scene?.id ?? NO_OWNER,
  });
  const { errors, isSaving, submit } = useMutationSubmit();

  const fieldErrors = resolveFieldErrors(errors, t);
  async function handleSubmit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const payload: CampaignEventInput = {
      ...draftToInput(draft),
      adventureId: owner.adventureId === NO_OWNER ? null : owner.adventureId,
      sceneId: owner.sceneId === NO_OWNER ? null : owner.sceneId,
    };

    const saved = await submit(() =>
      isEditMode
        ? updateCampaignEvent(event.id, payload)
        : createCampaignEvent(campaignId, payload)
    );
    if (!saved) return;

    router.refresh();
    onSaved();
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
      <FormErrorSummary errors={errors} meta={formMeta} />
      <CalendarEventFields
        draft={draft}
        onChange={(changes) =>
          setDraft((current) => ({ ...current, ...changes }))
        }
        systems={systems}
        displaySystemId={displaySystemId}
        fieldErrors={fieldErrors}
      />
      <EventOwnerSelects
        ownerOptions={ownerOptions}
        adventureId={owner.adventureId}
        sceneId={owner.sceneId}
        onChange={setOwner}
      />
      <FormActions
        submitLabel={
          isEditMode
            ? t("calendar.event.form.editButton")
            : t("calendar.event.form.createButton")
        }
        cancelLabel={t("common.form.cancel")}
        onCancel={onCancel}
        isPending={isSaving}
      />
    </form>
  );
}
