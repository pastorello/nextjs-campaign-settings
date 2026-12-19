"use client";

import { useState } from "react";

import { MONTHS_PER_YEAR } from "@/app/lib/calendar/monthLengths";
import { DAYS_PER_WEEK } from "@/app/lib/calendar/weekdayOf";
import createDateSystem from "@/app/lib/data/calendar/createDateSystem";
import updateDateSystem from "@/app/lib/data/calendar/updateDateSystem";
import updateUniversalDateSystem from "@/app/lib/data/calendar/updateUniversalDateSystem";
import DateSystemMetaField from "@/app/lib/definitions/enums/calendar/DateSystemMetaField";
import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import DateSystemInput from "@/app/lib/definitions/interfaces/calendar/DateSystemInput";
import MutationResult from "@/app/lib/definitions/types/MutationResult";

export type DateSystemTextField = Exclude<
  DateSystemMetaField,
  | DateSystemMetaField.anchorYear
  | DateSystemMetaField.monthNames
  | DateSystemMetaField.weekdayNames
>;

/** A name list's draft, padded to its fixed length so every input exists. */
function namesDraft(names: readonly string[] | undefined, length: number) {
  return Array.from({ length }, (_, index) => names?.[index] ?? "");
}

/**
 * A date system's form draft and the save it turns into: a create, an
 * update, or — for the universal count — only the fields it may change.
 */
export function useDateSystemDraft(system: DateSystem | undefined) {
  const isUniversal = system?.isUniversal ?? false;
  const [text, setText] = useState<Record<DateSystemTextField, string>>({
    name: system?.name ?? "",
    anchorEvent: system?.anchorEvent ?? "",
    afterLabel: system?.afterLabel ?? "",
    afterAbbrev: system?.afterAbbrev ?? "",
    beforeLabel: system?.beforeLabel ?? "",
    beforeAbbrev: system?.beforeAbbrev ?? "",
  });
  const [anchorYear, setAnchorYear] = useState(
    system === undefined ? "" : String(system.anchorYear)
  );
  const [monthNames, setMonthNames] = useState(() =>
    namesDraft(system?.monthNames, MONTHS_PER_YEAR)
  );
  const [weekdayNames, setWeekdayNames] = useState(() =>
    namesDraft(system?.weekdayNames, DAYS_PER_WEEK)
  );
  const isAnchorChanged =
    system !== undefined &&
    !isUniversal &&
    anchorYear.trim() !== "" &&
    Number(anchorYear) !== system.anchorYear;

  function setTextField(field: DateSystemTextField, value: string) {
    setText((current) => ({ ...current, [field]: value }));
  }

  function save(): Promise<MutationResult> {
    const common = {
      name: text.name,
      afterLabel: text.afterLabel,
      afterAbbrev: text.afterAbbrev,
      monthNames,
      weekdayNames,
    };
    const full: DateSystemInput = {
      ...common,
      anchorEvent: text.anchorEvent,
      // An empty year is NaN, which the validator refuses as a field error.
      anchorYear: anchorYear.trim() === "" ? Number.NaN : Number(anchorYear),
      beforeLabel: text.beforeLabel,
      beforeAbbrev: text.beforeAbbrev,
    };
    if (system === undefined) return createDateSystem(full);
    if (isUniversal) return updateUniversalDateSystem(common);
    return updateDateSystem({ ...full, id: system.id });
  }

  return {
    isUniversal,
    text,
    setTextField,
    anchorYear,
    setAnchorYear,
    isAnchorChanged,
    monthNames,
    setMonthNames,
    weekdayNames,
    setWeekdayNames,
    save,
  };
}
