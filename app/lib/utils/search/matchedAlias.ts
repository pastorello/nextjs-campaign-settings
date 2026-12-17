import { splitSearchAliases } from "@/app/lib/utils/validators/searchAliasesValidator";

/**
 * The alias that explains a search hit (SPEC-041 §5.3): when `name` does not
 * contain `term` but one of the record's aliases does, the first such alias
 * in the DM's written order; otherwise `undefined`, so a hit on the name
 * shows no hint. Matching mirrors `getQuery`'s clause — a case-insensitive
 * substring of one alias at a time, the term as typed — so the hint agrees
 * with why the database returned the row.
 */
export default function matchedAlias(
  term: string,
  name: string,
  searchAliases: string | null | undefined
): string | undefined {
  const needle = term.toLocaleLowerCase();
  if (needle === "" || name.toLocaleLowerCase().includes(needle)) {
    return undefined;
  }
  return splitSearchAliases(searchAliases ?? "").find((alias) =>
    alias.toLocaleLowerCase().includes(needle)
  );
}
