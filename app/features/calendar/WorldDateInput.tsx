"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";

import { parseWorldDateFields } from "@/app/lib/calendar/parseWorldDateFields";
import Select from "@/app/features/records/forms/inputs/Select";
import WorldDatePreview from "./WorldDatePreview";
import WorldDateSystemSelect from "./WorldDateSystemSelect";
import WorldDateNumberField from "./WorldDateNumberField";
import WorldHourSelect from "./WorldHourSelect";
import type WorldDateInputProps from "./worldDateInputProps";

const GRID_WITH_HOUR = "grid grid-cols-2 gap-3 sm:grid-cols-6";
const GRID_WITHOUT_HOUR = "grid grid-cols-2 gap-3 sm:grid-cols-4";
import { useWorldDateDraft } from "./useWorldDateDraft";

/**
 * Entering a date (SPEC-014 §5.8): a date system (the default unless
 * switched), the year in that system, the month by name, the day and an
 * optional hour, converted to a universal day as the DM types. Out-of-range
 * days and dates before the dawn of time are flagged on the field that
 * causes them, with the same keys `universalDayValidator` refuses with on
 * the server.
 *
 * A bespoke control, not a `PageMeta` control type (SPEC-014 §7, T4): its
 * value is two columns (`startDay` + `startHour`) and it needs the date
 * systems as data, which no `ControlProps` control receives; the date
 * fields still declare their `PageMeta` validator and label key
 * (`universalDayValidator`, `worldHourValidator`), and the form hands them
 * to this control — ADR-0011's "shared either way".
 */
export default function WorldDateInput({
  legend,
  systems,
  value,
  onChange,
  initialSystemId,
  error,
  hasHour = true,
}: WorldDateInputProps) {
  const t = useTranslations("calendar.input");
  const id = useId();
  const { system, fields, update, changeSystem } = useWorldDateDraft({
    systems,
    value,
    onChange,
    initialSystemId,
    hasHour,
  });
  if (system === undefined) return null;
  const parsed = parseWorldDateFields(fields, system);
  return (
    <fieldset
      className="rounded-md border border-rule p-3"
      aria-describedby={error === undefined ? undefined : `${id}-error`}
    >
      <legend className="px-1 font-display text-sm font-medium text-ink">
        {legend}
      </legend>
      {/* The hour takes two columns: in one, the "no hour" label was cut
          off in the today dialog (browser QA sweep, 2026-12-17). */}
      <div className={hasHour ? GRID_WITH_HOUR : GRID_WITHOUT_HOUR}>
        <WorldDateSystemSelect
          systems={systems}
          systemId={system.id}
          isWide={hasHour}
          onChange={changeSystem}
        />
        <WorldDateNumberField
          id={`${id}-year`}
          label={t("year")}
          value={fields.year}
          error={parsed.errors.year}
          onChange={(year) => update({ ...fields, year }, system)}
        />
        <MonthSelect
          monthNames={system.monthNames}
          monthIndex={fields.monthIndex}
          onChange={(monthIndex) => update({ ...fields, monthIndex }, system)}
        />
        <WorldDateNumberField
          id={`${id}-day`}
          label={t("day")}
          value={fields.day}
          min={1}
          max={31}
          error={parsed.errors.day}
          onChange={(day) => update({ ...fields, day }, system)}
        />
        {hasHour && (
          <WorldHourSelect
            hour={fields.hour}
            onChange={(hour) => update({ ...fields, hour }, system)}
          />
        )}
      </div>
      <WorldDatePreview
        universalDay={parsed.universalDay}
        hour={fields.hour}
        system={system}
      />
      {error !== undefined && (
        <p id={`${id}-error`} className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}

function MonthSelect({
  monthNames,
  monthIndex,
  onChange,
}: {
  monthNames: readonly string[];
  monthIndex: number;
  onChange: (monthIndex: number) => void;
}) {
  const t = useTranslations("calendar.input");
  return (
    <div className="sm:col-span-2">
      <Select
        label={t("month")}
        buttonClassName="text-sm"
        shouldKeepOrder
        value={monthIndex}
        options={monthNames.map((name, index) => ({
          value: index,
          label: name,
        }))}
        onChange={(next) => onChange(Number(next))}
      />
    </div>
  );
}
