import validateParams, { RawSearchParams } from "./validateParams";
import MetaConfigKey from "../definitions/types/MetaConfigKey";
import pageMetaFields from "../config/pageMetaFields";
import FieldType from "../definitions/types/FieldType";
import isValidString from "../utils/validators/isValidString";
import isListInteger from "../utils/validators/isListInteger";
import { DEFAULT_ITEMS_PER_PAGE } from "../config/constants";
import logServerIssue from "../notifications/logServerIssue";
import type {
  QueryOptions,
  WhereCondition,
  WhereClause,
  OrderByClause,
  Query,
} from "../definitions/types/QueryClauses";

const paramValidator: Record<FieldType, (aValue: unknown) => boolean> = {
  [FieldType.integer]: isListInteger,
  // The URL's parsed JSON (TD-189): only one id, as a JSON number, filters.
  [FieldType.array]: isListInteger,
  [FieldType.string]: (aValue) => isValidString(aValue),
  [FieldType.boolean]: (aValue) =>
    aValue === "true" || aValue === true || aValue === 1 || aValue === "1",
};

/**
 * Builds a Prisma `{ where, skip, take, orderBy }` from validated search params
 * and the fields a page enables.
 *
 * `getQuery` is polymorphic across the four domains, so it constructs a generic
 * `WhereClause`. A caller narrows it to a specific model by supplying the type
 * parameter — `getQuery<Prisma.spellsWhereInput>(…)` — which Prisma's structural
 * where inputs accept. The single `as TWhere` below is that one narrowing.
 */
export default function getQuery<TWhere = WhereClause>(
  searchParams: RawSearchParams,
  enabledMeta: MetaConfigKey[],
  {
    itemsPerPage = DEFAULT_ITEMS_PER_PAGE,
    searchAliases = false,
    sortKeys = [],
  }: QueryOptions = {}
): Query<TWhere> {
  const validatedParams = validateParams(searchParams);
  const whereClause: WhereClause = {};

  if (validatedParams.query) {
    const contains: WhereCondition = {
      contains: validatedParams.query,
      mode: "insensitive",
    };
    if (searchAliases) {
      // SPEC-041 T3: the name or any alias. The alias column holds one alias
      // per line, so a substring match on it is a match on one alias — a
      // term cannot span two, since the newline is never in a query. Nested
      // in `AND`, not a top-level `OR`: `buildLocationWhere` spreads its own
      // `OR` into the where, and a second one at the top would replace this.
      whereClause.AND = [
        { OR: [{ name: contains }, { searchAliases: contains }] },
      ];
    } else {
      whereClause.name = contains;
    }
  }

  // One record through the same reader as its list (SPEC-033 T1's export
  // of a single record): every domain's table has an `id`, so it filters on
  // any page without being one of its `queryFields`.
  const { id } = validatedParams;
  if (isListInteger(id)) {
    whereClause.id = id;
  }

  enabledMeta.forEach((item: MetaConfigKey) => {
    if (!pageMetaFields[item]) {
      // A key in `enabledMeta` with no declaration is a programming error, not
      // something a user can act on — and this runs on the server anyway.
      logServerIssue(
        `getQuery: no metadata declared for field "${item}" (value: ${String(
          validatedParams[item]
        )})`
      );
    }

    const fieldType = pageMetaFields[item].fieldType;
    // `item` is a metadata field key, so this is the mapped half of
    // SearchParams: string | number | boolean | null.
    const value = validatedParams[item];

    if (
      value !== null &&
      value !== undefined &&
      paramValidator[fieldType](value)
    ) {
      whereClause[item] =
        fieldType === FieldType.array ? { hasSome: [value] } : value;
    }
  });

  const actualPage = validatedParams.page || 1;
  const orderBy: OrderByClause[] = [];

  const { sortFields } = validatedParams;
  if (typeof sortFields === "object" && sortFields !== null) {
    const terms: [string, unknown][] = Object.entries(sortFields);
    for (const [field, direction] of terms) {
      // The URL's terms reach Prisma's `orderBy` (TD-171): only one of this
      // page's sortable columns and a plain direction pass. Not any declared
      // field (TD-189): `pageMetaFields` is flat across domains, so another
      // domain's field or a relation list passed and Prisma rejected it.
      if (
        (direction === "asc" || direction === "desc") &&
        sortKeys.includes(field)
      ) {
        orderBy.push({ [field]: direction });
      }
    }
  }

  orderBy.push({ name: validatedParams.sort === "desc" ? "desc" : "asc" });
  // Names are not unique: without a unique last key, rows that share a name
  // may come back in a different order on each query, and a page boundary
  // between them shows one twice and skips the other.
  orderBy.push({ id: "asc" });

  return {
    where: whereClause as TWhere,
    skip: itemsPerPage * (actualPage - 1),
    take: itemsPerPage,
    orderBy,
  };
}
