"use client";

import { useState } from "react";

import { parseWorldDateFields } from "@/app/lib/calendar/parseWorldDateFields";
import { resolveDisplayDateSystem } from "@/app/lib/calendar/resolveDisplayDateSystem";
import type WorldDateFields from "@/app/lib/calendar/WorldDateFields";
import { worldDateFieldsFromDay } from "@/app/lib/calendar/worldDateFieldsFromDay";
import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import WorldDateValue from "@/app/lib/definitions/interfaces/calendar/WorldDateValue";

/**
 * The date being typed: its system and its fields, kept as typed (a year
 * half-typed is not a date yet) and reported as a universal day through
 * `onChange` at every change. `system` is `undefined` only when the world
 * has no date system at all.
 */
export function useWorldDateDraft({
  systems,
  value,
  onChange,
  initialSystemId,
  hasHour,
}: {
  systems: readonly DateSystem[];
  value: WorldDateValue;
  onChange: (value: WorldDateValue) => void;
  initialSystemId: number | undefined;
  hasHour: boolean;
}) {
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

  function update(nextFields: WorldDateFields, nextSystem: DateSystem) {
    setFields(nextFields);
    const next = parseWorldDateFields(nextFields, nextSystem);
    onChange({ universalDay: next.universalDay, hour: nextFields.hour });
  }

  function changeSystem(systemId: number) {
    const nextSystem = systems.find((candidate) => candidate.id === systemId);
    if (!nextSystem || system === undefined) return;
    setSystem(nextSystem);
    const universalDay = parseWorldDateFields(fields, system).universalDay;
    // A date already typed stays the same day, re-labelled in the new
    // system; a half-typed one keeps its fields and is re-read there.
    update(
      universalDay === null
        ? fields
        : worldDateFieldsFromDay(universalDay, fields.hour, nextSystem),
      nextSystem
    );
  }

  return { system, fields, update, changeSystem };
}
