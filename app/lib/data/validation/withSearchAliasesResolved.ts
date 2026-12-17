import { splitSearchAliases } from "@/app/lib/utils/validators/searchAliasesValidator";

/**
 * A validated create/update payload with its search aliases (SPEC-041 §5.1)
 * as they are written: an alias equal to the record's name — compared
 * case-insensitively, as the field validator compares aliases with each
 * other — is dropped, and no aliases at all is `null`, the column's "none".
 *
 * Runs where both values are known: on the whole payload, after each field
 * validated. A payload without `searchAliases` is returned unchanged. An
 * update that carries the aliases but not the name has no name to compare
 * with here; its action compares against the stored one through
 * `dropAliasEqualToStoredName`.
 */
export default function withSearchAliasesResolved<
  T extends Record<string, unknown>,
>(data: T): T {
  if (typeof data.searchAliases !== "string") return data;
  return {
    ...data,
    searchAliases: aliasesWithoutName(
      data.searchAliases,
      typeof data.name === "string" ? data.name : undefined
    ),
  };
}

/** `text`'s aliases without one equal to `name`; `null` when none remain. */
export function aliasesWithoutName(
  text: string,
  name: string | undefined
): string | null {
  const nameKey = name?.trim().toLocaleLowerCase();
  const aliases = splitSearchAliases(text).filter(
    (alias) => alias.toLocaleLowerCase() !== nameKey
  );
  return aliases.length > 0 ? aliases.join("\n") : null;
}
