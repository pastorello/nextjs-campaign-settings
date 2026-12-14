"use client";

import Link from "next/link";
import clsx from "clsx";
import { useTranslations } from "next-intl";

import type { CalendarView } from "@/app/lib/calendar/parseMonthGridParams";
import useSearchParamsHref from "@/app/lib/hooks/useSearchParamsHref";

const VIEWS: CalendarView[] = ["grid", "list"];

/**
 * Switches a calendar page between its chronological list and its month
 * grid (SPEC-014 §5.6, T7). The view is the `?view=` URL parameter — the
 * month grid when absent (SPEC-037 T5) — so it survives a reload and keeps the page's filters.
 */
export default function CalendarViewSwitch({ view }: { view: CalendarView }) {
  const t = useTranslations("calendar.grid");
  const hrefWith = useSearchParamsHref();

  return (
    <nav aria-label={t("viewLabel")} className="mt-4 flex gap-1">
      {VIEWS.map((option) => {
        const isCurrent = option === view;
        return (
          <Link
            key={option}
            href={hrefWith({
              view: option === "list" ? "list" : null,
            })}
            aria-current={isCurrent ? "page" : undefined}
            className={clsx(
              "rounded-md border px-3 py-1 text-sm",
              isCurrent
                ? "border-accent bg-accent text-on-accent"
                : "border-rule-strong bg-surface-raised text-ink hover:bg-surface-alt"
            )}
          >
            {t(option === "grid" ? "month" : "list")}
          </Link>
        );
      })}
    </nav>
  );
}
