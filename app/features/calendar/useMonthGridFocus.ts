"use client";

import { KeyboardEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { adjacentMonth } from "@/app/lib/calendar/adjacentMonth";
import { monthRange } from "@/app/lib/calendar/monthRange";
import type { MonthView, MonthViewDay } from "@/app/lib/calendar/MonthView";
import { monthGridKeyTarget } from "./monthGridKeyTarget";
import useMonthGridHref from "./useMonthGridHref";

/**
 * The month grid's roving focus (SPEC-014 T9): one day is the grid's Tab
 * stop — today when shown, else the 1st, then wherever the viewer last was.
 * The focused day is tied to the month it was chosen in, so another month
 * starts from its default day. `shouldFocus` asks for DOM focus: set by a
 * key, not by a click or Tab, which already put the focus there.
 */
export function useMonthGridFocus<Event>(
  month: MonthView<Event>,
  today: number | null,
  weekLength: number
) {
  const router = useRouter();
  const monthHref = useMonthGridHref();
  const [focused, setFocused] = useState<{
    firstDay: number;
    day: number;
    shouldFocus: boolean;
  } | null>(null);
  const daysInMonth = month.days.length;
  const todayInMonth =
    today !== null && today >= month.firstDay && today <= month.lastDay
      ? today - month.firstDay + 1
      : null;
  const activeDay =
    focused !== null && focused.firstDay === month.firstDay
      ? Math.min(focused.day, daysInMonth)
      : (todayInMonth ?? 1);
  const cellRefs = useRef(new Map<number, HTMLTableCellElement>());

  useEffect(() => {
    if (focused?.shouldFocus && focused.firstDay === month.firstDay) {
      cellRefs.current.get(activeDay)?.focus();
    }
  }, [focused, month.firstDay, activeDay]);

  function turnMonth(offset: -1 | 1) {
    const target = adjacentMonth(month, offset);
    if (target === null) return;
    setFocused({
      firstDay: monthRange(target).firstDay,
      day: activeDay,
      shouldFocus: true,
    });
    router.push(monthHref(target));
  }

  function handleKeyDown(
    cell: MonthViewDay<Event>,
    keyEvent: KeyboardEvent<HTMLTableCellElement>
  ) {
    if (keyEvent.altKey || keyEvent.ctrlKey || keyEvent.metaKey) return;
    const target = monthGridKeyTarget(keyEvent.key, {
      day: cell.day,
      weekday: cell.weekday,
      daysInMonth,
      weekLength,
    });
    if (target === null) return;
    keyEvent.preventDefault();
    if (target.kind === "month") turnMonth(target.offset);
    else
      setFocused({
        firstDay: month.firstDay,
        day: target.day,
        shouldFocus: true,
      });
  }

  function handleFocus(day: number) {
    if (day !== activeDay) {
      setFocused({ firstDay: month.firstDay, day, shouldFocus: false });
    }
  }

  function cellRef(day: number) {
    return (element: HTMLTableCellElement | null) => {
      if (element) cellRefs.current.set(day, element);
      else cellRefs.current.delete(day);
    };
  }

  return { activeDay, handleKeyDown, handleFocus, cellRef };
}
