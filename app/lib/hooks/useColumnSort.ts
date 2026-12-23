"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import SortOrder from "../definitions/types/SortOrder";

const toSortOrder = (value: unknown): SortOrder | null =>
  value === SortOrder.asc || value === SortOrder.desc ? value : null;

/** The column's own entry in the URL's `sortFields`, which anyone can edit. */
function directionIn(
  sortFields: string | null,
  fieldKey: string
): SortOrder | null {
  if (!sortFields) return null;
  try {
    const terms = JSON.parse(sortFields) as unknown;
    if (typeof terms !== "object" || terms === null) return null;
    return toSortOrder(
      Object.entries(terms).find(([k]) => k === fieldKey)?.[1]
    );
  } catch {
    return null;
  }
}

/**
 * One list column's sort, read from and written to the URL. `direction` is
 * null when the list is not sorted by this column. A list nobody has sorted is
 * in name order (`getQuery`), so its name column says so.
 *
 * The first click sorts ascending, whatever another column was sorted by, and
 * each next one turns the order round.
 */
export default function useColumnSort(fieldKey: string) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const sortFields = searchParams.get("sortFields");
  const direction =
    sortFields === null && fieldKey === "name"
      ? (toSortOrder(searchParams.get("sort")) ?? SortOrder.asc)
      : directionIn(sortFields, fieldKey);

  const onSort = () => {
    const next = direction === SortOrder.asc ? SortOrder.desc : SortOrder.asc;
    const params = new URLSearchParams(searchParams);
    params.set("sort", next);
    params.set("sortFields", JSON.stringify({ [fieldKey]: next }));
    params.set("page", "1");
    router.replace(`${pathname}?${params.toString()}`);
  };

  return { direction, onSort };
}
