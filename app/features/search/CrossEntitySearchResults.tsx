"use client";

import { useTranslations } from "next-intl";

import type { SearchAllDomainsResult } from "@/app/lib/data/search/searchAllDomains";
import {
  SEARCH_DOMAIN_ORDER,
  type HeadingNamespace,
} from "./searchDomainOrder";
import SearchResultGroup from "./SearchResultGroup";

function useGroupHeading() {
  const tCards = useTranslations("common.cards");
  const tNav = useTranslations("common.nav");
  const tGroups = useTranslations("search.page.groups");
  const translators: Record<HeadingNamespace, (key: string) => string> = {
    "common.cards": tCards,
    "common.nav": tNav,
    "search.page.groups": tGroups,
  };
  return (namespace: HeadingNamespace, key: string) =>
    translators[namespace](key);
}

export default function CrossEntitySearchResults({
  term,
  results,
}: {
  term: string;
  results: SearchAllDomainsResult;
}) {
  const t = useTranslations("search.page");
  const headingFor = useGroupHeading();

  if (!term) {
    return <p className="text-ink-muted">{t("prompt")}</p>;
  }

  const hasAnyMatch = SEARCH_DOMAIN_ORDER.some(
    ({ domain }) => results[domain].total > 0
  );

  if (!hasAnyMatch) {
    return <p className="text-ink-muted">{t("noMatches", { term })}</p>;
  }

  return (
    <div>
      {SEARCH_DOMAIN_ORDER.map(({ domain, headingNamespace, headingKey }) => (
        <SearchResultGroup
          key={domain}
          domain={domain}
          group={results[domain]}
          heading={headingFor(headingNamespace, headingKey)}
          term={term}
        />
      ))}
    </div>
  );
}
