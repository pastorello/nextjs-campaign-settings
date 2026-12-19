import type { ReactNode } from "react";
import clsx from "clsx";

import { displayFont } from "@/app/styles/fonts";
import Ornament from "@/app/components/typography/Ornament";

/**
 * Every page's one header (SPEC-037 §5.6): the `h1` in Cinzel with the
 * `Ornament` under it, an optional subtitle line, and the page's actions
 * on the right ("Modifica", "Nuovo…"), wrapping under the title on a
 * narrow screen. It replaced the pages' own `h1` variants.
 */
const PageHeader = ({
  children,
  className,
  subtitle,
  actions,
}: {
  children: ReactNode;
  className?: string;
  /** One line under the ornament: what the page holds, or its key facts. */
  subtitle?: ReactNode;
  /** Shown at the title's right, such as SPEC-037's "Modifica". */
  actions?: ReactNode;
}) => {
  return (
    <div
      className={clsx(
        "flex w-full flex-wrap items-end justify-between gap-4",
        className
      )}
    >
      <div className="flex flex-col gap-2">
        <h1
          className={`${displayFont.className} text-3xl/tight font-bold text-ink`}
        >
          {children}
        </h1>
        <Ornament />
        {subtitle && (
          <div className="max-w-[640px] text-lg text-ink-muted">{subtitle}</div>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
};

export default PageHeader;
