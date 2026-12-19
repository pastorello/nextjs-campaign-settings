"use client";

import { useEffect, type RefObject } from "react";
import type { FocusReturnTarget } from "@/app/modules/maps/lib/utils/keyboardActivation";

/**
 * TD-133: a keyboard-opened popover takes focus (its first action, not the
 * close button) and, on close, gives it back to the marker — unless focus
 * has already moved somewhere on purpose, e.g. into the panel "Modifica"
 * opened. A click-opened popover leaves focus alone.
 *
 * The first enabled button wins, in this order: the actions, "Apri mappa"
 * (a player's popover has no actions block, SPEC-022 T7), then the popover
 * itself, whose only button left is "close" (a landmark, or a place with no
 * map yet).
 */
export function usePopoverFocus({
  returnFocusTo,
  isPositioned,
  actionsRef,
  openMapRef,
  popoverRef,
}: {
  returnFocusTo: FocusReturnTarget | null;
  isPositioned: boolean;
  actionsRef: RefObject<HTMLElement | null>;
  openMapRef: RefObject<HTMLElement | null>;
  popoverRef: RefObject<HTMLElement | null>;
}): void {
  useEffect(() => {
    if (!returnFocusTo || !isPositioned) return;

    [actionsRef, openMapRef, popoverRef]
      .map((section) =>
        section.current?.querySelector<HTMLButtonElement>(
          "button:not([disabled])"
        )
      )
      .find((button) => button)
      ?.focus();

    const popover = popoverRef.current;
    return () => {
      const active = document.activeElement;
      const focusWasLost =
        active === null ||
        active === document.body ||
        (popover?.contains(active) ?? false);
      if (focusWasLost && returnFocusTo.isConnected) {
        returnFocusTo.focus({ preventScroll: true });
      }
    };
  }, [returnFocusTo, isPositioned, actionsRef, openMapRef, popoverRef]);
}
