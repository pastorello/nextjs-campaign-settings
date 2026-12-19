"use client";

import { FormEvent } from "react";
import { useTranslations } from "next-intl";

import { FormActions } from "@/app/components/forms/FormActions";
import { useRouter } from "@/i18n/navigation";
import useMutationSubmit from "@/app/lib/hooks/useMutationSubmit";
import dateSystemMeta from "@/app/lib/config/calendar/dateSystemMeta";
import DateSystemMetaField from "@/app/lib/definitions/enums/calendar/DateSystemMetaField";
import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import TextInput from "@/app/features/records/forms/inputs/TextInput";
import FormErrorSummary from "@/app/features/records/forms/FormErrorSummary";
import NameListFieldset from "./NameListFieldset";
import {
  type DateSystemTextField,
  useDateSystemDraft,
} from "./useDateSystemDraft";

interface DateSystemFormProps {
  /** The system being edited; absent to create a new one. */
  system?: DateSystem;
  onCancel: () => void;
  onSaved: () => void;
}

/**
 * Creates or edits a date system (SPEC-014 §5.2) — the bespoke editor §7
 * calls for, whose fields' validators and label keys are
 * `dateSystemMeta`'s (ADR-0011). The universal count shows only what the DM
 * may change on it: its name, its year label and abbreviation, its months
 * and weekdays — never an anchor, and it has no years "before".
 *
 * Editing a system's anchor year warns, as soon as the year differs from
 * the saved one, that every date's year in that system re-labels (§5.2);
 * no event moves, so the save itself needs no confirmation.
 */
export default function DateSystemForm({
  system,
  onCancel,
  onSaved,
}: DateSystemFormProps) {
  const t = useTranslations();
  const router = useRouter();
  const { errors, isSaving, submit } = useMutationSubmit();
  const draft = useDateSystemDraft(system);
  const { isUniversal } = draft;
  const label = (field: DateSystemMetaField) =>
    t(dateSystemMeta[field].labelKey);
  const textInput = (field: DateSystemTextField) => (
    <TextInput
      label={label(field)}
      value={draft.text[field]}
      onChange={(value) => draft.setTextField(field, String(value))}
    />
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!(await submit(draft.save))) return;
    router.refresh();
    onSaved();
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
      <FormErrorSummary errors={errors} meta={dateSystemMeta} />
      <div className="grid gap-3 sm:grid-cols-2">
        {textInput(DateSystemMetaField.name)}
        {!isUniversal && textInput(DateSystemMetaField.anchorEvent)}
        {!isUniversal && (
          <AnchorYearField
            label={label(DateSystemMetaField.anchorYear)}
            value={draft.anchorYear}
            isChanged={draft.isAnchorChanged}
            onChange={draft.setAnchorYear}
          />
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {textInput(DateSystemMetaField.afterLabel)}
        {textInput(DateSystemMetaField.afterAbbrev)}
        {!isUniversal && textInput(DateSystemMetaField.beforeLabel)}
        {!isUniversal && textInput(DateSystemMetaField.beforeAbbrev)}
      </div>
      <NameListFieldset
        legend={label(DateSystemMetaField.monthNames)}
        names={draft.monthNames}
        itemLabel={(number) => t("calendar.systems.form.monthName", { number })}
        gridClassName="sm:grid-cols-3"
        onChange={draft.setMonthNames}
      />
      <NameListFieldset
        legend={label(DateSystemMetaField.weekdayNames)}
        names={draft.weekdayNames}
        itemLabel={(number) =>
          t("calendar.systems.form.weekdayName", { number })
        }
        gridClassName="sm:grid-cols-4"
        onChange={draft.setWeekdayNames}
      />
      <FormActions
        submitLabel={
          system === undefined
            ? t("calendar.systems.form.createButton")
            : t("common.form.save")
        }
        cancelLabel={t("common.form.cancel")}
        onCancel={onCancel}
        isPending={isSaving}
      />
    </form>
  );
}

function AnchorYearField({
  label,
  value,
  isChanged,
  onChange,
}: {
  label: string;
  value: string;
  isChanged: boolean;
  onChange: (value: string) => void;
}) {
  const t = useTranslations("calendar.systems.form");
  return (
    <div>
      <TextInput
        label={label}
        value={value}
        onChange={(next) => onChange(String(next))}
      />
      {isChanged && (
        <p
          role="status"
          className="mt-1 rounded-md border border-ornament bg-surface-alt p-2 text-sm text-ink"
        >
          {t("anchorWarning")}
        </p>
      )}
    </div>
  );
}
