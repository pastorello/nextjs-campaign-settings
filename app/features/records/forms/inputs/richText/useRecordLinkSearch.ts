"use client";

import { useRef, useState } from "react";
import { useDebouncedCallback } from "use-debounce";

import useGameSystem from "@/app/lib/hooks/useGameSystem";
import searchRecordLinks from "@/app/lib/data/search/searchRecordLinks";
import type { SearchAllDomainsResult } from "@/app/lib/data/search/searchAllDomains";
import { RECORD_LINK_DOMAINS } from "@/app/lib/definitions/types/RecordLinkDomain";
import isValidString from "@/app/lib/utils/validators/isValidString";

/** Same wait as the list pages' search box (`app/features/records/filters/search.tsx`). */
const SEARCH_DEBOUNCE_MS = 300;

export type RecordLinkSearchState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error" }
  | { status: "done"; term: string; result: SearchAllDomainsResult };

/**
 * The link picker's search (SPEC-019 T4): SPEC-011's cross-entity search
 * under the route's system, debounced, with only the latest request allowed
 * to land. Results come grouped by domain, in the search page's order.
 */
export function useRecordLinkSearch() {
  const system = useGameSystem();
  const [search, setSearch] = useState<RecordLinkSearchState>({
    status: "idle",
  });
  const latestRequest = useRef(0);

  const runSearch = useDebouncedCallback(async (term: string) => {
    const request = ++latestRequest.current;
    if (!isValidString(term.trim())) {
      setSearch({ status: "idle" });
      return;
    }
    setSearch({ status: "loading" });
    try {
      const result = await searchRecordLinks(term, system);
      if (request === latestRequest.current) {
        setSearch({ status: "done", term, result });
      }
    } catch {
      if (request === latestRequest.current) setSearch({ status: "error" });
    }
  }, SEARCH_DEBOUNCE_MS);

  const groups =
    search.status === "done"
      ? RECORD_LINK_DOMAINS.map((domain) => ({
          domain,
          items: search.result[domain].items,
        })).filter(({ items }) => items.length > 0)
      : [];

  return { search, groups, runSearch };
}
