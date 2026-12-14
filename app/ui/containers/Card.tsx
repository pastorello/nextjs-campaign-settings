import clsx from "clsx";
import type { ElementType, ReactNode } from "react";

/**
 * A raised parchment panel (SPEC-035 §5.4). `featured` adds the double frame
 * — a ring of page ground, then a rule — for the one card a page is about
 * (an NPC's summary, the map's place panel). Lists stay flat: do not use
 * `featured` on a card that repeats. `compact` trades the panel's padding for
 * a tighter one, for a record card stacked in a library (SPEC-035 T3).
 */
const Card = ({
  as: Element = "div",
  featured = false,
  compact = false,
  className,
  children,
  ...rest
}: {
  as?: ElementType;
  featured?: boolean;
  compact?: boolean;
  className?: string;
  children: ReactNode;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "data-testid"?: string;
}) => (
  <Element
    className={clsx(
      "rounded-lg border border-rule bg-surface-raised text-ink",
      compact ? "p-4" : "p-6",
      featured &&
        "shadow-[0_0_0_4px_var(--color-surface),0_0_0_5px_var(--color-rule)]",
      className
    )}
    {...rest}
  >
    {children}
  </Element>
);

export default Card;
