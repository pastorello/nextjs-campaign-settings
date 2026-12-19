import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import WorldDateValue from "@/app/lib/definitions/interfaces/calendar/WorldDateValue";

/** What a form hands `WorldDateInput`. */
export default interface WorldDateInputProps {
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
