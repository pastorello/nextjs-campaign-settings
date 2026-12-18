import clsx from "clsx";
import type { ReactNode } from "react";

export interface EyebrowProps {
  children: ReactNode;
  /** The element it is: a heading, a term, or a plain line. */
  as?: "p" | "span" | "h2" | "h3" | "h4" | "dt" | undefined;
  className?: string | undefined;
}

/** The small capitals label above a value or a group: a heading's eyebrow. */
export function Eyebrow({
  children,
  as: Element = "p",
  className,
}: EyebrowProps) {
  return (
    <Element
      className={clsx(
        "font-display text-sm font-semibold tracking-[0.12em] text-ink-muted uppercase",
        className
      )}
    >
      {children}
    </Element>
  );
}
