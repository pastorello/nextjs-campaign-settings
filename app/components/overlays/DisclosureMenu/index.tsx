"use client";

import clsx from "clsx";
import { useEffect, useId, useRef, type ReactNode } from "react";

const ALIGN_CLASSES = {
  start: "[position-area:bottom_span-right]",
  end: "[position-area:bottom_span-left]",
} as const;

export interface DisclosureMenuProps {
  /** The trigger's content; with no visible text, pass `label`. */
  trigger: ReactNode;
  /** The trigger's accessible name. */
  label?: string | undefined;
  triggerClassName: string;
  align?: keyof typeof ALIGN_CLASSES | undefined;
  /** The menu closes whenever this changes, e.g. the current path. */
  dismissKey?: string | undefined;
  className?: string | undefined;
  children: ReactNode;
}

export function DisclosureMenu({
  trigger,
  label,
  triggerClassName,
  align = "end",
  dismissKey,
  className,
  children,
}: DisclosureMenuProps) {
  const panelId = useId();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panel.current?.hidePopover();
  }, [dismissKey]);

  return (
    <>
      <button
        type="button"
        aria-label={label}
        popoverTarget={panelId}
        className={triggerClassName}
      >
        {trigger}
      </button>
      <div
        ref={panel}
        id={panelId}
        popover="auto"
        className={clsx(
          "inset-auto m-0 mt-2 overflow-visible rounded-lg border border-rule bg-surface-raised p-2 text-ink shadow-lg",
          ALIGN_CLASSES[align],
          className
        )}
      >
        {children}
      </div>
    </>
  );
}
