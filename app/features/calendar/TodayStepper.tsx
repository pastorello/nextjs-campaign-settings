"use client";

import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";

import { Button } from "@/app/components/buttons/Button";
import { formatHour } from "@/app/lib/calendar/formatHour";
import Select from "@/app/features/records/forms/inputs/Select";

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
/** The hour list's "no hour" entry; a listbox value cannot be `null`. */
const NO_HOUR = -1;

/** A day or an hour either way, or straight to an hour (SPEC-036). */
export default function TodayStepper({
  currentDay,
  currentHour,
  isSaving,
  onMoveDays,
  onMoveHours,
  onHourChange,
}: {
  currentDay: number;
  currentHour: number | null;
  isSaving: boolean;
  onMoveDays: (delta: number) => void;
  onMoveHours: (delta: number) => void;
  onHourChange: (hour: number | null) => void;
}) {
  const t = useTranslations("calendar.today");
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <Button
        variant="secondary"
        onClick={() => onMoveDays(-1)}
        aria-label={t("previousDay")}
        disabled={currentDay === 0 || isSaving}
      >
        <ChevronLeft aria-hidden="true" className="size-4" />
        <span className="hidden sm:inline">{t("previousDay")}</span>
      </Button>
      <Button
        variant="secondary"
        onClick={() => onMoveHours(-1)}
        aria-label={t("previousHour")}
        disabled={(currentDay === 0 && (currentHour ?? 0) === 0) || isSaving}
      >
        <Minus aria-hidden="true" className="size-4" />
      </Button>
      <div className="w-28">
        <Select
          ariaLabel={t("hour")}
          buttonClassName="text-sm"
          shouldKeepOrder
          disabled={isSaving}
          value={currentHour ?? NO_HOUR}
          options={[
            { value: NO_HOUR, label: "—" },
            ...HOURS.map((hour) => ({ value: hour, label: formatHour(hour) })),
          ]}
          onChange={(next) =>
            onHourChange(next === NO_HOUR ? null : Number(next))
          }
        />
      </div>
      <Button
        variant="secondary"
        onClick={() => onMoveHours(1)}
        aria-label={t("nextHour")}
        disabled={isSaving}
      >
        <Plus aria-hidden="true" className="size-4" />
      </Button>
      <Button
        variant="secondary"
        onClick={() => onMoveDays(1)}
        aria-label={t("nextDay")}
        disabled={isSaving}
      >
        <span className="hidden sm:inline">{t("nextDay")}</span>
        <ChevronRight aria-hidden="true" className="size-4" />
      </Button>
    </div>
  );
}
