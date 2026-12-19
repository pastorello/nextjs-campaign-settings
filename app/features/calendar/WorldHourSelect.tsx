"use client";

import { useTranslations } from "next-intl";

import { formatHour } from "@/app/lib/calendar/formatHour";
import Select from "@/app/features/records/forms/inputs/Select";

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
/** The hour list's "no hour" entry; a listbox value cannot be `null`. */
const NO_HOUR = -1;

/** A world date's optional hour, "no hour" first. */
export default function WorldHourSelect({
  hour,
  onChange,
}: {
  hour: number | null;
  onChange: (hour: number | null) => void;
}) {
  const t = useTranslations("calendar.input");
  return (
    <div className="sm:col-span-2">
      <Select
        label={t("hour")}
        buttonClassName="text-sm"
        shouldKeepOrder
        value={hour ?? NO_HOUR}
        options={[
          { value: NO_HOUR, label: t("noHour") },
          ...HOURS.map((option) => ({
            value: option,
            label: formatHour(option),
          })),
        ]}
        onChange={(next) => onChange(next === NO_HOUR ? null : Number(next))}
      />
    </div>
  );
}
