"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@/app/components/buttons/Button";
import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import WorldDateValue from "@/app/lib/definitions/interfaces/calendar/WorldDateValue";
import WorldDateInput from "./WorldDateInput";

/**
 * "Imposta data": jump to any date in any of the world's systems. Open from
 * the start while the campaign has no current day.
 */
export default function TodaySetDate({
  systems,
  displaySystem,
  initialValue,
  isOpen,
  isPending,
  onSet,
}: {
  systems: readonly DateSystem[];
  displaySystem: DateSystem;
  initialValue: WorldDateValue;
  isOpen: boolean;
  isPending: boolean;
  onSet: (value: { universalDay: number; hour: number | null }) => void;
}) {
  const t = useTranslations("calendar.today");
  const [jump, setJump] = useState<WorldDateValue>(initialValue);
  const [jumpKey, setJumpKey] = useState(0);
  function jumpTo() {
    if (jump.universalDay === null) return;
    onSet({ universalDay: jump.universalDay, hour: jump.hour });
    setJumpKey((key) => key + 1);
  }
  return (
    <details
      className="rounded-md border border-rule p-3"
      open={isOpen}
      data-testid="today-jump"
    >
      <summary className="cursor-pointer text-sm font-medium text-accent">
        {t("setDate.summary")}
      </summary>
      <div className="mt-3 space-y-3">
        <WorldDateInput
          key={jumpKey}
          legend={t("setDate.legend")}
          systems={systems}
          value={jump}
          onChange={setJump}
          initialSystemId={displaySystem.id}
        />
        <div className="flex justify-end">
          <Button
            onClick={jumpTo}
            disabled={jump.universalDay === null}
            isPending={isPending}
          >
            {t("setDate.button")}
          </Button>
        </div>
      </div>
    </details>
  );
}
