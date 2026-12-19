import { getTranslations } from "next-intl/server";
import { Metadata } from "next";

import Search from "@/app/features/records/filters/search";
import PageHeader from "@/app/components/typography/PageHeader";
import ResolvedPins from "@/app/features/pins/ResolvedPins";
import CrossEntitySearchResults from "@/app/features/search/CrossEntitySearchResults";
import searchAllDomains from "@/app/lib/data/search/searchAllDomains";
import SearchParams from "@/app/lib/definitions/interfaces/pages/SearchParams";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("search.page");
  return { title: t("title") };
}

/**
 * The cross-entity search page (SPEC-011 T2) — one read across the world's
 * domains and the route system's catalogues (ADR-0013 rule 10) via
 * `searchAllDomains`, rendered as up to six grouped result
 * lists by `CrossEntitySearchResults`. Reuses `app/features/records/filters/search.tsx` for the
 * debounced input: the same 300ms-debounced `?query=` pattern every list
 * page already uses, writing to this page's own pathname.
 *
 * Sits under `/dashboard/[system]/search`, so it inherits the same proxy-matched
 * auth gate as every other `/dashboard/**` page (`proxy.ts`) — no extra
 * guard needed here, since this is a read with no mutation (non-negotiable
 * rule #1 is about mutations).
 */
export default async function SearchPage(props: {
  params: Promise<{ system: string }>;
  searchParams?: Promise<SearchParams>;
}) {
  const { system } = await props.params;
  const t = await getTranslations("search.page");
  const searchParams = await props.searchParams;
  const term = searchParams?.query ?? "";
  const results = await searchAllDomains(term, system);

  return (
    <div className="w-full">
      <PageHeader className="mb-4">{t("title")}</PageHeader>
      <div className="mb-6">
        <Search placeholder={t("searchPlaceholder")} />
      </div>
      {/* SPEC-040 T5: a DM can pin a result without opening its list. */}
      <ResolvedPins system={system}>
        <CrossEntitySearchResults term={term} results={results} />
      </ResolvedPins>
    </div>
  );
}
