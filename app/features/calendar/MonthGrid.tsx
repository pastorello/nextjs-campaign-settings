"use client";

import { ReactNode, useId, useState } from "react";
import { useTranslations } from "next-intl";

import { formatSystemYear } from "@/app/lib/calendar/formatWorldDate";
import type { MonthView } from "@/app/lib/calendar/MonthView";
import { systemYearFromUniversalYear } from "@/app/lib/calendar/systemYear";
import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import { Dialog } from "@/app/components/overlays/Dialog";
import MonthGridDay from "./MonthGridDay";
import type { GridEvent, MonthGridItemStyle } from "./monthGridTypes";
import { useMonthGridFocus } from "./useMonthGridFocus";

interface MonthGridProps<Event extends GridEvent> {
  month: MonthView<Event>;
  /** The system whose weekday and month names, and years, are shown. */
  displaySystem: DateSystem;
  /**
   * The campaign's current day (SPEC-014 §5.5): highlighted, the days
   * before it dimmed. Absent on world history, which has no today.
   */
  today?: number | null | undefined;
  itemKey: (event: Event) => string | number;
  itemStyle: (event: Event) => MonthGridItemStyle;
  /** Whether an event opens its edit form; all do when absent. */
  isEditable?: ((event: Event) => boolean) | undefined;
  /** The edit form the list uses; `close` ends it. */
  renderForm: (event: Event, close: () => void) => ReactNode;
}

/**
 * One month as a calendar (SPEC-014 §5.6, T7), shared by world history and
 * the campaign calendar: seven columns headed by the displayed system's
 * weekday names, each day with its number, moon phase (when the moon has
 * a reference), zodiac sign and events. A multi-day event appears on each
 * of its days, marked where it continues; a yearly event on every year's
 * page. An editable event is a button that opens the list's edit form.
 *
 * An ARIA grid (T9): one day is the grid's single Tab stop (today when
 * shown, else the 1st, then wherever the viewer last was); arrows move a
 * day or a week, Home/End to the row's ends, PageUp/PageDown to the
 * previous/next month (`monthGridKeyTarget`). Only the focused day's events
 * are in the Tab order, so Tab goes from the day into its events and then
 * out of the grid, instead of through every event of the month.
 */
export default function MonthGrid<Event extends GridEvent>({
  month,
  displaySystem,
  today = null,
  itemKey,
  itemStyle,
  isEditable = () => true,
  renderForm,
}: MonthGridProps<Event>) {
  const t = useTranslations("calendar");
  const [editing, setEditing] = useState<Event | null>(null);
  const captionId = useId();
  const focus = useMonthGridFocus(
    month,
    today,
    displaySystem.weekdayNames.length
  );

  return (
    // `relative`: the cells' `sr-only` labels are absolutely positioned, and
    // without a positioned ancestor inside the scroller they escape its
    // clipping and widen the whole page on a phone.
    <div className="relative mt-6 overflow-x-auto">
      <table
        role="grid"
        aria-labelledby={captionId}
        className="w-full min-w-[640px] table-fixed border-collapse"
        data-testid="month-grid"
      >
        <caption
          id={captionId}
          className="mb-2 text-left font-display text-xl font-semibold"
        >
          {t("grid.caption", monthCaptionValues(month, displaySystem))}
        </caption>
        <WeekdayHeader names={displaySystem.weekdayNames} />
        <tbody>
          {month.weeks.map((week, row) => (
            <tr key={row} role="row">
              {week.map((cell, column) =>
                cell === null ? (
                  <td
                    key={`blank-${column}`}
                    role="gridcell"
                    className="border border-rule bg-surface-sunken"
                  />
                ) : (
                  <MonthGridDay
                    key={cell.universalDay}
                    cell={cell}
                    today={today}
                    isActive={cell.day === focus.activeDay}
                    cellRef={focus.cellRef(cell.day)}
                    onKeyDown={(keyEvent) =>
                      focus.handleKeyDown(cell, keyEvent)
                    }
                    onFocus={() => focus.handleFocus(cell.day)}
                    itemKey={itemKey}
                    itemStyle={itemStyle}
                    isEditable={isEditable}
                    onEdit={setEditing}
                  />
                )
              )}
            </tr>
          ))}
        </tbody>
      </table>

      {editing !== null && (
        <Dialog title={editing.title} onClose={() => setEditing(null)}>
          {renderForm(editing, () => setEditing(null))}
        </Dialog>
      )}
    </div>
  );
}

function WeekdayHeader({ names }: { names: readonly string[] }) {
  return (
    <thead>
      <tr role="row">
        {names.map((name, weekday) => (
          <th
            key={weekday}
            scope="col"
            role="columnheader"
            className="border border-rule bg-surface-alt p-1 font-display text-sm font-medium tracking-[.08em] text-ink-muted uppercase"
          >
            {name}
          </th>
        ))}
      </tr>
    </thead>
  );
}

function monthCaptionValues(
  month: { monthIndex: number; universalYear: number },
  system: DateSystem
) {
  return {
    month: system.monthNames[month.monthIndex] ?? "",
    year: formatSystemYear(
      systemYearFromUniversalYear(month.universalYear, system.anchorYear),
      system
    ),
  };
}
