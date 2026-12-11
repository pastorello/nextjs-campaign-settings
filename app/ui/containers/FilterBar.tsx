import { ReactNode } from "react";
import { useTranslations } from "next-intl";

/**
 * The panel that holds a list's filter groups (SPEC-037 §5.4): one raised
 * card under the toolbar, a group per row, in place of the old grids of
 * filled buttons separated by rules.
 */
export default function FilterBar({ children }: { children: ReactNode }) {
  const t = useTranslations("common.filters");

  return (
    <section
      aria-label={t("label")}
      className="mb-4 flex flex-col gap-3 rounded-lg border border-rule bg-surface-raised p-4"
    >
      {children}
    </section>
  );
}
