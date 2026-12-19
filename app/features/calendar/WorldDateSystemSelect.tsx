"use client";

import { useTranslations } from "next-intl";

import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import Select from "@/app/features/records/forms/inputs/Select";

/** The date system a world date is typed in; full width above the parts. */
export default function WorldDateSystemSelect({
  systems,
  systemId,
  isWide,
  onChange,
}: {
  systems: readonly DateSystem[];
  systemId: number;
  isWide: boolean;
  onChange: (systemId: number) => void;
}) {
  const t = useTranslations("calendar.input");
  return (
    <div
      className={
        isWide ? "col-span-2 sm:col-span-6" : "col-span-2 sm:col-span-4"
      }
    >
      <Select
        label={t("system")}
        buttonClassName="text-sm"
        shouldKeepOrder
        value={systemId}
        options={systems.map((candidate) => ({
          value: candidate.id,
          label: candidate.name,
        }))}
        onChange={(next) => onChange(Number(next))}
      />
    </div>
  );
}
