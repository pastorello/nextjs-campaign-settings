import pageMetaFields from "@/app/lib/config/pageMetaFields";
import pagesConfig from "@/app/lib/config/pagesConfig";
import queryFields from "@/app/lib/config/queryFields";
import type PageMeta from "@/app/lib/definitions/interfaces/meta/PageMeta";
import type MetaConfigKey from "@/app/lib/definitions/types/MetaConfigKey";
import type PageType from "@/app/lib/definitions/types/PageType";

import type { RawSearchParams } from "../validateParams";
import type VisibilityScope from "./VisibilityScope";

/** A page's fields declared `dmOnly` in their `PageMeta` (SPEC-022 §5). */
export function dmOnlyFields(pageType: PageType): MetaConfigKey[] {
  return pagesConfig[pageType].fields.filter((key) => {
    // Widened to the interface: the registry's own type is each entry's
    // literal, and only the entries that declare `dmOnly` carry the key.
    const meta: PageMeta = pageMetaFields[key];
    return meta.dmOnly === true;
  });
}

/**
 * A list's query as the reader may run it (SPEC-022 T8b). For the DM it is
 * unchanged. For a player the DM-only fields leave the filterable fields
 * and their parameters are dropped: filtering by a secret is a way to read
 * it. `sortFields` is dropped whole (TD-171): sorting by a hidden zone,
 * faction or relation count reads it too, and a player has no sort control
 * (`SortableHeader` renders only in the DM's table).
 */
export function readerQueryInput(
  pageType: PageType,
  params: RawSearchParams,
  scope: VisibilityScope
): { params: RawSearchParams; fields: MetaConfigKey[] } {
  if (scope.kind === "all") {
    return { params, fields: queryFields[pageType] };
  }
  const hidden = new Set<string>(dmOnlyFields(pageType));
  const fields = queryFields[pageType].filter((key) => !hidden.has(key));
  const safe = Object.fromEntries(
    Object.entries(params).filter(
      ([key]) => key !== "sortFields" && !hidden.has(key)
    )
  );
  return { params: safe, fields };
}

/**
 * Rows as the reader may receive them: for a player, each DM-only field
 * holds its `PageMeta` default instead of its value, so it never reaches
 * the response.
 */
export function forReader<TRow extends object>(
  pageType: PageType,
  rows: TRow[],
  scope: VisibilityScope
): TRow[] {
  if (scope.kind === "all") return rows;
  const blanks = Object.fromEntries(
    dmOnlyFields(pageType).map((key) => [key, pageMetaFields[key].defaultValue])
  );
  return rows.map((row) => ({ ...row, ...blanks }));
}

/** `where` narrowed by the scope's fragment, leaving it as is for the DM. */
export function andWhere<TWhere extends object>(
  where: TWhere,
  scopeWhere: object
): TWhere {
  return Object.keys(scopeWhere).length === 0
    ? where
    : ({ AND: [where, scopeWhere] } as TWhere);
}
