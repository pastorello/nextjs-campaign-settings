"use client";

import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { dashboardPath } from "@/i18n/dashboardPath";
import useGameSystem from "@/app/lib/hooks/useGameSystem";
import recordHref, {
  RECORD_LIST_PATH,
} from "@/app/lib/utils/search/recordHref";
import type {
  SearchDomain,
  SearchDomainGroup,
} from "@/app/lib/data/search/searchAllDomains";
import SearchResultRow from "./SearchResultRow";

interface SearchResultGroupProps {
  domain: SearchDomain;
  group: SearchDomainGroup;
  heading: string;
  term: string;
}

/**
 * One domain's results, with a "see all" link to its list page when the
 * group is capped. Where each result and each link lead is
 * `recordHref`/`RECORD_LIST_PATH`, shared with record links (SPEC-019).
 */
export default function SearchResultGroup({
  domain,
  group,
  heading,
  term,
}: SearchResultGroupProps) {
  const t = useTranslations("search.page");
  const system = useGameSystem();
  const count = group.hasMore ? `${group.total}+` : String(group.total);
  const listPath = RECORD_LIST_PATH[domain];

  if (group.total === 0) return null;

  return (
    <section className="mb-6">
      <h2 className="mb-2 font-display text-lg font-semibold">
        {heading} (<span role="status">{count}</span>)
      </h2>
      <ul
        data-testid={`search-group-${domain}`}
        className="divide-y divide-rule rounded-lg border border-rule bg-surface-raised"
      >
        {group.items.map((item) => (
          <SearchResultRow
            key={item.id}
            domain={domain}
            item={item}
            heading={heading}
            href={recordHref(system, domain, item)}
          />
        ))}
      </ul>
      {listPath && group.total > group.items.length && (
        <Link
          href={dashboardPath(
            system,
            `${listPath}?query=${encodeURIComponent(term)}`
          )}
          className="mt-1 inline-block text-sm text-accent hover:underline"
        >
          {t("seeAll", { count, domain: heading })}
        </Link>
      )}
    </section>
  );
}
