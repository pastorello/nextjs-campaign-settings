"use client";

import { useTranslations } from "next-intl";
import { useClearSearchParams } from "@/app/lib/actions/search/useClearSearchParams";

/**
 * "Azzera filtri": clears the list's search and filters. A link-style text
 * button beside the result count (SPEC-037 §5.4), not a filled button — it
 * is the quietest action on the toolbar.
 */
export function ResetButton() {
  const t = useTranslations("common.filters");
  const clearSearchParams = useClearSearchParams();

  return (
    <button
      type="button"
      onClick={clearSearchParams}
      className="shrink-0 text-accent underline underline-offset-2 hover:text-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      {t("reset")}
    </button>
  );
}
