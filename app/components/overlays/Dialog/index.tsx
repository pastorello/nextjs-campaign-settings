"use client";

import clsx from "clsx";
import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

export interface DialogProps {
  title: string;
  description?: string | undefined;
  /** Called on Esc or a click outside (`closedby="any"`); the caller unmounts it. */
  onClose: () => void;
  size?: "sm" | "md" | undefined;
  children: ReactNode;
}

/** A modal native `<dialog>`, open while mounted: render it only when open. */
export function Dialog({
  title,
  description,
  onClose,
  size = "md",
  children,
}: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const opener =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    element.showModal();
    return () => {
      element.close();
      opener?.focus();
    };
  }, []);

  if (typeof document === "undefined") return null;

  return createPortal(
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      closedby="any"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={clsx(
        "m-auto max-h-[calc(100dvh-2rem)] w-fit rounded-lg border border-rule bg-surface-raised p-0 text-ink backdrop:bg-ink/40",
        size === "sm"
          ? "max-w-[min(25rem,calc(100%-2rem))]"
          : "max-w-[min(56.25rem,calc(100%-2rem))]"
      )}
    >
      <div className="space-y-4 p-12">
        <h2 id={titleId} className="font-display text-xl font-bold">
          {title}
        </h2>
        {description && <p id={descriptionId}>{description}</p>}
        {children}
      </div>
    </dialog>,
    document.body
  );
}
