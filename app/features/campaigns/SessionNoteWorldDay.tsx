"use client";

import { useTranslations } from "next-intl";

import type DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import CheckboxInput from "@/app/features/records/forms/inputs/CheckboxInput";
import WorldDateInput from "@/app/features/calendar/WorldDateInput";

export interface WorldDayDraft {
  hasWorldDay: boolean;
  worldDay: number | null;
}

interface SessionNoteWorldDayProps {
  legend: string;
  value: WorldDayDraft;
  onChange: (value: WorldDayDraft) => void;
  systems: readonly DateSystem[];
  displaySystemId?: number | undefined;
}

/** "Data nel mondo": whether the entry has an in-world day, and which. */
export default function SessionNoteWorldDay({
  legend,
  value,
  onChange,
  systems,
  displaySystemId,
}: SessionNoteWorldDayProps) {
  const t = useTranslations("sessionNote.form");
  return (
    <>
      <CheckboxInput
        label={t("hasWorldDay")}
        value={value.hasWorldDay}
        onChange={(checked) =>
          onChange({ ...value, hasWorldDay: checked === true })
        }
      />
      {value.hasWorldDay && (
        <WorldDateInput
          legend={legend}
          systems={systems}
          value={{ universalDay: value.worldDay, hour: null }}
          onChange={(date) =>
            onChange({ ...value, worldDay: date.universalDay })
          }
          initialSystemId={displaySystemId}
          hasHour={false}
        />
      )}
    </>
  );
}
