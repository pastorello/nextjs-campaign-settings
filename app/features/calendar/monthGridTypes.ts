import type { GridEventDates } from "@/app/lib/calendar/MonthView";

/** What the month grid needs of an event. */
export interface GridEvent extends GridEventDates {
  id: number;
  title: string;
}

/** How one event is drawn in a day cell. */
export interface MonthGridItemStyle {
  className: string;
  testId: string;
  /** Read before the title by a screen reader, e.g. "World history". */
  label?: string | undefined;
}
