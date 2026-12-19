"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

/** The URL parameter the switch writes, and its two values. */
export const VIEW_PARAM = "view";
export type CardListView = "rows" | "cards";

/** The list's view from its search params: rows unless `view=cards`. */
export function cardListView(value: string | null | undefined): CardListView {
  return value === "cards" ? "cards" : "rows";
}

/**
 * Switches a Daggerheart catalogue list between rows and a grid of card
 * views: domain cards (SPEC-021 §5.3), ancestries and communities (SPEC-027
 * §5.3). The choice lives in the URL (`?view=cards`), so it
 * survives a reload, a filter change and a shared link; rows are the default
 * and write no parameter.
 */
export default function CardListViewSwitch() {
  const t = useTranslations("daggerheart.view");
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const current = cardListView(searchParams.get(VIEW_PARAM));

  const select = (view: CardListView) => {
    const params = new URLSearchParams(searchParams);
    if (view === "cards") params.set(VIEW_PARAM, view);
    else params.delete(VIEW_PARAM);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  };

  // A segmented ink toggle (SPEC-037 §5.4), not two filled red buttons: the
  // selected half is filled ink, like an active filter chip.
  return (
    <div
      role="group"
      aria-label={t("label")}
      className="inline-flex overflow-hidden rounded-md border border-rule-strong"
    >
      {(["rows", "cards"] as const).map((view) => (
        <button
          key={view}
          type="button"
          aria-pressed={current === view}
          className={`min-h-9 px-4 text-[15px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus ${
            current === view
              ? "bg-ink text-surface-raised"
              : "bg-surface-raised text-ink hover:text-accent"
          }`}
          onClick={() => select(view)}
        >
          {t(view)}
        </button>
      ))}
    </div>
  );
}
