import clsx from "clsx";
import type { ElementType, ReactNode } from "react";

/**
 * A raised parchment panel (SPEC-035 §5.4). `featured` adds the double frame
 * — a ring of page ground, then a rule — for the one card a page is about
 * (an NPC's summary, the map's place panel). Lists stay flat: do not use
 * `featured` on a card that repeats.
 */
const Card = ({
  as: Element = "div",
  featured = false,
  className,
  children,
  ...rest
}: {
  as?: ElementType;
  featured?: boolean;
  className?: string;
  children: ReactNode;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}) => (
  <Element
    className={clsx(
      "rounded-lg border border-rule bg-surface-raised p-6 text-ink",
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
