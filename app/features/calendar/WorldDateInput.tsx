"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";

import { formatHour } from "@/app/lib/calendar/formatHour";
import {
  parseWorldDateFields,
  type WorldDateSubField,
} from "@/app/lib/calendar/parseWorldDateFields";
import { resolveDisplayDateSystem } from "@/app/lib/calendar/resolveDisplayDateSystem";
import type WorldDateFields from "@/app/lib/calendar/WorldDateFields";
import { worldDateFieldsFromDay } from "@/app/lib/calendar/worldDateFieldsFromDay";
import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import WorldDateValue from "@/app/lib/definitions/interfaces/calendar/WorldDateValue";
import Select from "@/app/features/records/forms/inputs/Select";
import WorldDate from "./WorldDate";

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
/** The hour list's "no hour" entry; a listbox value cannot be `null`. */
const NO_HOUR = -1;

const CONTROL_CLASS =
  "h-[32px] w-full rounded-md border border-rule-strong bg-surface-raised px-[5px] text-sm text-ink focus:outline-2 focus:outline-offset-1 focus:outline-focus aria-invalid:border-danger";

interface WorldDateInputProps {
  /** The field's label, resolved from its `PageMeta.labelKey` by the form. */
  legend: string;
  /** Every date system, as `fetchDateSystems` returns them. */
  systems: readonly DateSystem[];
  /**
   * The starting value. Read once: the input keeps its own draft (a year
   * half-typed is not a date yet) and reports every change through
   * `onChange`, like the other bespoke forms' fields.
   */
  value: WorldDateValue;
  onChange: (value: WorldDateValue) => void;
  /** The system the input opens in; the world default when absent. */
  initialSystemId?: number | undefined;
  /**
   * A refusal the fields cannot see on their own — "end before start" from
   * the form's validator — already translated, shown under the fieldset.
   */
  error?: string | undefined;
  /**
   * Whether the hour is asked for (the default). A field that stores only a
   * day — a session note's in-world day (SPEC-039) — turns it off, and the
   * input then always reports `hour: null`.
   */
  hasHour?: boolean;
}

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
  const t = useTranslations();
  const id = useId();
  const [system, setSystem] = useState(() =>
    resolveDisplayDateSystem(systems, initialSystemId ?? null)
  );
  const [fields, setFields] = useState<WorldDateFields>(() =>
    system === undefined
      ? { year: "", monthIndex: 0, day: "", hour: hasHour ? value.hour : null }
      : worldDateFieldsFromDay(
          value.universalDay,
          hasHour ? value.hour : null,
          system
        )
  );

  if (system === undefined) return null;

  const parsed = parseWorldDateFields(fields, system);

  function update(nextFields: WorldDateFields, nextSystem: DateSystem) {
    setFields(nextFields);
    const next = parseWorldDateFields(nextFields, nextSystem);
    onChange({ universalDay: next.universalDay, hour: nextFields.hour });
  }

  function changeSystem(systemId: number) {
    const nextSystem = systems.find((candidate) => candidate.id === systemId);
    if (!nextSystem) return;
    setSystem(nextSystem);
    // A date already typed stays the same day, re-labelled in the new
    // system; a half-typed one keeps its fields and is re-read there.
    update(
      parsed.universalDay === null
        ? fields
        : worldDateFieldsFromDay(parsed.universalDay, fields.hour, nextSystem),
      nextSystem
    );
  }

  const errorId = (field: WorldDateSubField) => `${id}-${field}-error`;
  const errorProps = (field: WorldDateSubField) =>
    parsed.errors[field]
      ? { "aria-invalid": true, "aria-describedby": errorId(field) }
      : {};
  const errorText = (field: WorldDateSubField) => {
    const message = parsed.errors[field];
    if (!message) return null;
    return (
      <p id={errorId(field)} className="mt-1 text-sm text-danger">
        {t(`common.fieldErrors.${message.key}`, message.values)}
      </p>
    );
  };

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
      <div
        className={
          hasHour
            ? "grid grid-cols-2 gap-3 sm:grid-cols-6"
            : "grid grid-cols-2 gap-3 sm:grid-cols-4"
        }
      >
        <div
          className={
            hasHour ? "col-span-2 sm:col-span-6" : "col-span-2 sm:col-span-4"
          }
        >
          <Select
            label={t("calendar.input.system")}
            buttonClassName="text-sm"
            shouldKeepOrder
            value={system.id}
            options={systems.map((candidate) => ({
              value: candidate.id,
              label: candidate.name,
            }))}
            onChange={(next) => changeSystem(Number(next))}
          />
        </div>
        <div>
          <label
            htmlFor={`${id}-year`}
            className="mb-1.5 block text-sm font-semibold text-ink"
          >
            {t("calendar.input.year")}
          </label>
          <input
            id={`${id}-year`}
            type="number"
            step={1}
            className={CONTROL_CLASS}
            value={fields.year}
            onChange={(event) =>
              update({ ...fields, year: event.target.value }, system)
            }
            {...errorProps("year")}
          />
          {errorText("year")}
        </div>
        <div className="sm:col-span-2">
          <Select
            label={t("calendar.input.month")}
            buttonClassName="text-sm"
            shouldKeepOrder
            value={fields.monthIndex}
            options={system.monthNames.map((name, index) => ({
              value: index,
              label: name,
            }))}
            onChange={(next) =>
              update({ ...fields, monthIndex: Number(next) }, system)
            }
          />
        </div>
        <div>
          <label
            htmlFor={`${id}-day`}
            className="mb-1.5 block text-sm font-semibold text-ink"
          >
            {t("calendar.input.day")}
          </label>
          <input
            id={`${id}-day`}
            type="number"
            min={1}
            max={31}
            step={1}
            className={CONTROL_CLASS}
            value={fields.day}
            onChange={(event) =>
              update({ ...fields, day: event.target.value }, system)
            }
            {...errorProps("day")}
          />
          {errorText("day")}
        </div>
        {hasHour && (
          <div className="sm:col-span-2">
            <Select
              label={t("calendar.input.hour")}
              buttonClassName="text-sm"
              shouldKeepOrder
              value={fields.hour ?? NO_HOUR}
              options={[
                { value: NO_HOUR, label: t("calendar.input.noHour") },
                ...HOURS.map((hour) => ({
                  value: hour,
                  label: formatHour(hour),
                })),
              ]}
              onChange={(next) =>
                update(
                  { ...fields, hour: next === NO_HOUR ? null : Number(next) },
                  system
                )
              }
            />
          </div>
        )}
      </div>
      {/* Always mounted, so a screen reader announces the date as it forms. */}
      <p className="mt-2 text-sm text-ink-muted" aria-live="polite">
        {parsed.universalDay !== null && (
          <>
            {t("calendar.input.preview")}{" "}
            <WorldDate
              universalDay={parsed.universalDay}
              hour={fields.hour}
              system={system}
            />
          </>
        )}
      </p>
      {error !== undefined && (
        <p id={`${id}-error`} className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}
