"use client";

import { FormActions } from "@/app/components/forms/FormActions";
import { FormEvent, useState } from "react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import useMutationSubmit from "@/app/lib/hooks/useMutationSubmit";
import createWorldHistoryEvent from "@/app/lib/data/calendar/createWorldHistoryEvent";
import updateWorldHistoryEvent from "@/app/lib/data/calendar/updateWorldHistoryEvent";
import calendarEventMeta from "@/app/lib/config/calendarEvent/calendarEventMeta";
import worldHistoryLinkMeta from "@/app/lib/config/calendarEvent/worldHistoryLinkMeta";
import WorldHistoryLinkField from "@/app/lib/definitions/enums/calendar/WorldHistoryLinkField";
import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import WorldHistoryEvent from "@/app/lib/definitions/interfaces/calendar/WorldHistoryEvent";
import WorldHistoryEventInput from "@/app/lib/definitions/interfaces/calendar/WorldHistoryEventInput";
import MetaValue from "@/app/lib/definitions/types/MetaValue";
import { ResolvedOption } from "@/app/lib/definitions/types/SelectOption";
import resolveFieldErrors from "@/app/lib/utils/i18n/resolveFieldErrors";
import Select from "@/app/features/records/forms/inputs/Select";
import FormErrorSummary from "@/app/features/records/forms/FormErrorSummary";
import { draftFromEvent, draftToInput } from "./calendarEventDraft";
import CalendarEventFields from "./CalendarEventFields";

/** The options each link multiselect offers, read by the page. */
export interface WorldHistoryLinkOptions {
  zones: ResolvedOption<number>[];
  npcs: ResolvedOption<number>[];
  deities: ResolvedOption<number>[];
  factions: ResolvedOption<number>[];
}

interface WorldHistoryEventFormProps {
  systems: readonly DateSystem[];
  /** The system the date inputs open in — the one the page shows. */
  displaySystemId: number;
  linkOptions: WorldHistoryLinkOptions;
  /** The event being edited; absent to create one. */
  event?: WorldHistoryEvent | undefined;
  onCancel: () => void;
  onSaved: () => void;
}

const formMeta = { ...calendarEventMeta, ...worldHistoryLinkMeta };

/** Each link select's field, and the options it picks from. */
const LINK_FIELDS: readonly [
  WorldHistoryLinkField,
  keyof WorldHistoryLinkOptions,
][] = [
  [WorldHistoryLinkField.zoneIds, "zones"],
  [WorldHistoryLinkField.npcIds, "npcs"],
  [WorldHistoryLinkField.deityIds, "deities"],
  [WorldHistoryLinkField.factionIds, "factions"],
];

const toIds = (value: MetaValue): number[] =>
  Array.isArray(value) ? value.map(Number) : [];

/**
 * Adds or edits a world history event (SPEC-014 §5.4, T5): title,
 * description, a start and an optional end — each a `WorldDateInput` —
 * "repeats every year", and the places, NPCs, deities and factions it
 * links. The fields' labels and validators are `calendarEventMeta` /
 * `worldHistoryLinkMeta`'s; the layout is this form's (ADR-0011).
 *
 * The end is behind a checkbox rather than an empty date input: the input
 * reports `null` both for "left blank" and "not a real date yet", so an
 * empty end could not be told apart from a mistyped one.
 */
export default function WorldHistoryEventForm({
  systems,
  displaySystemId,
  linkOptions,
  event,
  onCancel,
  onSaved,
}: WorldHistoryEventFormProps) {
  const t = useTranslations();
  const router = useRouter();
  const isEditMode = event !== undefined;

  const [draft, setDraft] = useState(() => draftFromEvent(event));
  const [links, setLinks] = useState<Record<WorldHistoryLinkField, number[]>>(
    () => ({
      zoneIds: ids(event?.zones),
      npcIds: ids(event?.npcs),
      deityIds: ids(event?.deities),
      factionIds: ids(event?.factions),
    })
  );
  const { errors, isSaving, submit } = useMutationSubmit();

  const fieldErrors = resolveFieldErrors(errors, t);

  async function handleSubmit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const payload: WorldHistoryEventInput = {
      ...draftToInput(draft),
      ...links,
    };

    const saved = await submit(() =>
      isEditMode
        ? updateWorldHistoryEvent(event.id, payload)
        : createWorldHistoryEvent(payload)
    );
    if (!saved) return;

    router.refresh();
    onSaved();
  }

  const label = (key: keyof typeof formMeta) => t(formMeta[key].labelKey);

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
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {LINK_FIELDS.map(([field, optionsKey]) => (
          <Select
            key={field}
            label={label(field)}
            value={links[field]}
            options={linkOptions[optionsKey]}
            multiple
            onChange={(value) =>
              setLinks((current) => ({ ...current, [field]: toIds(value) }))
            }
          />
        ))}
      </div>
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

function ids(rows: readonly { id: number }[] | undefined): number[] {
  return rows?.map(({ id }) => id) ?? [];
}
