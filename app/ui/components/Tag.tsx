import clsx from "clsx";
import type { ReactNode } from "react";

/**
 * A gilt outline chip for a short label: a level, a faction, a place
 * (SPEC-035 §5.4). Text only; a tag that navigates wraps itself in a link.
 */
const Tag = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <span
    className={clsx(
      "inline-flex items-center rounded-full border border-ornament px-3 py-0.5 text-sm text-ornament",
      className
    )}
  >
    {children}
  </span>
);

export default Tag;
