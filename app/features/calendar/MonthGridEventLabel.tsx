"use client";

import { useTranslations } from "next-intl";

import { formatHour } from "@/app/lib/calendar/formatHour";
import type { MonthDayEvent } from "@/app/lib/calendar/MonthView";
import type { GridEvent } from "./monthGridTypes";

/**
 * One event's text in a day cell: its kind for a screen reader, its hours,
 * and arrows where it continues from the day before or into the next.
 */
export default function MonthGridEventLabel<Event extends GridEvent>({
  placement,
  label,
}: {
  placement: MonthDayEvent<Event>;
  label?: string | undefined;
}) {
  const t = useTranslations("calendar");
  const { event, startHour, endHour } = placement;
  return (
    <>
      {label !== undefined && <span className="sr-only">{label}: </span>}
      {placement.continuesFromBefore && (
        <>
          <span aria-hidden="true">← </span>
          <span className="sr-only">({t("grid.continuesFromBefore")}) </span>
        </>
      )}
      {startHour !== null && <span>{formatHour(startHour)} </span>}
      <span>{event.title}</span>
      {endHour !== null && (
        <span>
          {" "}
          {t("history.list.rangeSeparator")} {formatHour(endHour)}
        </span>
      )}
      {placement.continuesAfter && (
        <>
          <span aria-hidden="true"> →</span>
          <span className="sr-only"> ({t("grid.continuesAfter")})</span>
        </>
      )}
    </>
  );
}
