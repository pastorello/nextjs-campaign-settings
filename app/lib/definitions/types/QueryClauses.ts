import type MetaValue from "./MetaValue";

/**
 * The shapes `getQuery` builds. They are intentionally structural: `getQuery` is
 * polymorphic across the four domains, so it produces a generic `where`, and the
 * caller narrows it to a specific `Prisma.<model>WhereInput` via `getQuery`'s
 * type parameter. Prisma's where inputs accept these structurally.
 */

/** One field condition in a where clause. */
export type WhereCondition =
  | MetaValue
  | { hasSome: MetaValue[] }
  | { contains: string; mode: "insensitive" };

/**
 * A where clause keyed by field name. `AND` / `OR` take nested clauses: the
 * alias search (SPEC-041 T3) matches the name or the aliases inside one `AND`.
 */
export type WhereClause = {
  [field: string]: WhereCondition | WhereClause[];
};

/** How `getQuery` builds a page's query beyond its search params. */
export interface QueryOptions {
  /** Rows per page; `DEFAULT_ITEMS_PER_PAGE` when absent. */
  itemsPerPage?: number;
  /**
   * The page's records carry search aliases (`hasSearchAliases`): the free
   * text matches the name or an alias, not the name alone (SPEC-041 §5.3).
   */
  searchAliases?: boolean;
  /**
   * The keys a URL `sortFields` term may order by: the list's sortable
   * columns (`sortableKeys`). None when absent, so the URL sorts nothing.
   */
  sortKeys?: readonly string[];
}

/** A single order-by term, e.g. `{ name: "asc" }`. */
export type OrderByClause = Record<string, "asc" | "desc">;

/** The full query object handed to Prisma's `findMany`. */
export interface Query<TWhere> {
  where: TWhere;
  skip: number;
  take: number;
  orderBy: OrderByClause[];
}
