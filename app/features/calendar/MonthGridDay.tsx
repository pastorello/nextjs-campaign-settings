"use client";

import type { KeyboardEvent, Ref } from "react";
import clsx from "clsx";
import { useTranslations } from "next-intl";

import type { MonthViewDay } from "@/app/lib/calendar/MonthView";
import { MOON_GLYPHS, ZODIAC_GLYPHS } from "./calendarGlyphs";
import MonthGridEventLabel from "./MonthGridEventLabel";
import type { GridEvent, MonthGridItemStyle } from "./monthGridTypes";

interface MonthGridDayProps<Event extends GridEvent> {
  cell: MonthViewDay<Event>;
  today: number | null;
  /** The grid's Tab stop: only its events are in the Tab order. */
  isActive: boolean;
  cellRef: Ref<HTMLTableCellElement>;
  onKeyDown: (keyEvent: KeyboardEvent<HTMLTableCellElement>) => void;
  onFocus: () => void;
  itemKey: (event: Event) => string | number;
  itemStyle: (event: Event) => MonthGridItemStyle;
  isEditable: (event: Event) => boolean;
  onEdit: (event: Event) => void;
}

/**
 * One day of the month grid: its number, moon phase and zodiac sign, then
 * its events, each a button to its edit form when editable. Today and the
 * past are not told by colour alone: today's word is shown, a past day's
 * number is struck through.
 */
export default function MonthGridDay<Event extends GridEvent>({
  cell,
  today,
  isActive,
  cellRef,
  onKeyDown,
  onFocus,
  ...events
}: MonthGridDayProps<Event>) {
  const isToday = today !== null && cell.universalDay === today;
  const isPast = today !== null && cell.universalDay < today;
  return (
    <td
      ref={cellRef}
      role="gridcell"
      tabIndex={isActive ? 0 : -1}
      onKeyDown={onKeyDown}
      onFocus={onFocus}
      className={clsx(
        "h-24 border border-rule p-1 align-top focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus",
        isPast ? "bg-surface-alt text-ink-muted" : "bg-surface-raised",
        isToday && "ring-2 ring-inset ring-accent"
      )}
      aria-current={isToday ? "date" : undefined}
      data-testid="month-grid-day"
      data-day={cell.day}
    >
      <DayHeading cell={cell} isToday={isToday} isPast={isPast} />
      {cell.events.length > 0 && (
        <DayEvents cell={cell} isActive={isActive} {...events} />
      )}
    </td>
  );
}

function DayHeading<Event>({
  cell,
  isToday,
  isPast,
}: {
  cell: MonthViewDay<Event>;
  isToday: boolean;
  isPast: boolean;
}) {
  const t = useTranslations("calendar");
  const moon =
    cell.moonPhase === null
      ? null
      : t("grid.moon", { phase: t(`moonPhases.${cell.moonPhase}`) });
  const zodiac = t("grid.zodiac", {
    sign: t(`zodiacSigns.${cell.zodiacSign}`),
  });
  return (
    <div className="flex items-start justify-between gap-1 text-sm">
      <span className="font-semibold">
        <span className={clsx(isPast && "line-through")}>{cell.day}</span>
        {isToday && <span className="font-normal"> ({t("grid.isToday")})</span>}
        {isPast && <span className="sr-only"> ({t("grid.isPast")})</span>}
      </span>
      <span className="flex gap-1">
        {moon !== null && cell.moonPhase !== null && (
          <span title={moon} data-testid="month-grid-moon">
            <span aria-hidden="true">{MOON_GLYPHS[cell.moonPhase]}</span>
            <span className="sr-only">{moon}</span>
          </span>
        )}
        <span title={zodiac}>
          <span aria-hidden="true">{ZODIAC_GLYPHS[cell.zodiacSign]}</span>
          <span className="sr-only">{zodiac}</span>
        </span>
      </span>
    </div>
  );
}

function DayEvents<Event extends GridEvent>({
  cell,
  isActive,
  itemKey,
  itemStyle,
  isEditable,
  onEdit,
}: Pick<
  MonthGridDayProps<Event>,
  "cell" | "isActive" | "itemKey" | "itemStyle" | "isEditable" | "onEdit"
>) {
  return (
    <ul className="mt-1 space-y-1">
      {cell.events.map((placement) => {
        const { event } = placement;
        const { className, testId, label } = itemStyle(event);
        const itemClass = clsx(
          "block w-full rounded px-1 text-left text-sm wrap-break-word",
          className
        );
        const text = (
          <MonthGridEventLabel placement={placement} label={label} />
        );
        return (
          <li
            key={`${itemKey(event)}-${placement.occurrenceStartDay}`}
            data-testid={testId}
          >
            {isEditable(event) ? (
              <button
                type="button"
                tabIndex={isActive ? 0 : -1}
                className={clsx(
                  itemClass,
                  "hover:underline focus-visible:outline-2 focus-visible:outline-focus"
                )}
                onClick={() => onEdit(event)}
              >
                {text}
              </button>
            ) : (
              <span className={itemClass}>{text}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
