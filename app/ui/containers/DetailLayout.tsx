import type { ReactNode } from "react";

/**
 * A record page with a side column (SPEC-037 §5.7): the text in a wide
 * main column and the record's data beside it, in an `aside` that stays in
 * view while the text scrolls. Below `lg` the aside comes first, so the
 * key numbers are read before the prose.
 */
const DetailLayout = ({
  children,
  aside,
  asideLabel,
}: {
  children: ReactNode;
  aside: ReactNode;
  /** The aside's accessible name, such as "Scheda della classe". */
  asideLabel: string;
}) => (
  <div className="flex flex-col gap-8 lg:flex-row-reverse lg:items-start">
    <aside
      aria-label={asideLabel}
      className="flex flex-col gap-4 lg:sticky lg:top-0 lg:w-72 lg:flex-none"
    >
      {aside}
    </aside>
    <div className="flex min-w-0 flex-1 flex-col gap-8">{children}</div>
  </div>
);

export default DetailLayout;
