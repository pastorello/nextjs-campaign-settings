"use client";

import { useFormatter, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import useGameSystem from "@/app/lib/hooks/useGameSystem";
import recordHref from "@/app/lib/utils/search/recordHref";
import type { RecentlyUpdatedItem } from "@/app/lib/data/search/fetchRecentlyUpdated";
import type { SearchDomain } from "@/app/lib/data/search/searchAllDomains";
import SEARCH_DOMAIN_ICONS from "@/app/features/search/searchDomainIcons";

/**
 * The overview's "Modificati di recente" (SPEC-038 §5.4): the records the DM
 * touched last, as search-style rows (icon, name link, domain label) with
 * their relative time. `now` comes from the server, so the times read the
 * same on both sides of hydration. Renders nothing when the list is empty;
 * the page shows it to a DM only.
 */
export default function RecentlyUpdated({
  items,
  now,
}: {
  items: RecentlyUpdatedItem[];
  now: Date;
}) {
  const t = useTranslations("common.dashboard");
  const tCards = useTranslations("common.cards");
  const tNav = useTranslations("common.nav");
  const tGroups = useTranslations("search.page.groups");
  const format = useFormatter();
  const system = useGameSystem();

  if (items.length === 0) return null;

  // The same labels the search page heads its groups with.
  const label = (domain: SearchDomain) => {
    if (domain === "factions") return tNav("factions");
    if (domain === "places") return tGroups("places");
    return tCards(domain);
  };

  return (
    <section
      aria-labelledby="overview-recent"
      className="flex flex-col gap-3"
      data-testid="recently-updated"
    >
      <h2
        id="overview-recent"
        className="font-display text-xl font-bold text-ink"
      >
        {t("recentlyUpdated")}
      </h2>
      <ul className="divide-y divide-rule rounded-lg border border-rule bg-surface-raised">
        {items.map((item) => {
          const Icon = SEARCH_DOMAIN_ICONS[item.domain];
          return (
            <li
              key={`${item.domain}-${item.id}`}
              className="flex items-center gap-3 px-4 py-3"
            >
              <Icon
                aria-hidden="true"
                className="size-5 shrink-0 text-ornament"
              />
              <p className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2">
                <Link
                  href={recordHref(system, item.domain, item)}
                  className="font-display font-semibold text-accent hover:underline"
                >
                  {item.name}
                </Link>
                <span className="text-sm text-ink-muted">
                  {label(item.domain)}
                </span>
              </p>
              <time
                dateTime={item.updatedAt.toISOString()}
                className="shrink-0 text-sm text-ink-muted"
              >
                {format.relativeTime(item.updatedAt, now)}
              </time>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
