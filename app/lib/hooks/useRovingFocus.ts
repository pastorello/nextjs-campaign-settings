"use client";

import { type KeyboardEvent, useRef, useState } from "react";

const MOVES: Record<string, (index: number, count: number) => number> = {
  ArrowRight: (index) => index + 1,
  ArrowLeft: (index) => index - 1,
  Home: () => 0,
  End: (_, count) => count - 1,
};

/**
 * A roving `tabIndex` for a WAI-ARIA toolbar: one Tab stop, arrows (wrapping)
 * and Home/End move focus between `count` items.
 */
export function useRovingFocus(count: number) {
  const [focusIndex, setFocusIndex] = useState(0);
  const refs = useRef<(HTMLElement | null)[]>([]);

  const onKeyDown = (event: KeyboardEvent) => {
    const move = MOVES[event.key];
    if (move === undefined) return;
    event.preventDefault();
    const next = (move(focusIndex, count) + count) % count;
    setFocusIndex(next);
    refs.current[next]?.focus();
  };

  return {
    onKeyDown,
    itemProps: (index: number) => ({
      ref: (element: HTMLElement | null) => {
        refs.current[index] = element;
      },
      tabIndex: index === focusIndex ? 0 : -1,
      onFocus: () => setFocusIndex(index),
    }),
  };
}
