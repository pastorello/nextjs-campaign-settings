import { z } from "zod";

/** At most this many aliases on one record (SPEC-041 §5 edge cases). */
export const SEARCH_ALIASES_MAX_COUNT = 20;

/** At most this many characters in one alias (SPEC-041 §5 edge cases). */
export const SEARCH_ALIAS_MAX_LENGTH = 100;

/**
 * Splits the stored or typed text into its aliases, normalised as SPEC-041
 * §5.1 says: one alias per line, each trimmed, blank lines dropped, and a
 * repeat — compared case-insensitively — dropped, keeping the first as
 * written. Order is otherwise the DM's.
 */
export function splitSearchAliases(text: string): string[] {
  const seen = new Set<string>();
  const aliases: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const alias = line.trim();
    const key = alias.toLocaleLowerCase();
    if (alias === "" || seen.has(key)) continue;
    seen.add(key);
    aliases.push(alias);
  }
  return aliases;
}

/**
 * A record's other names (SPEC-041, ADR-0029): free text holding one alias
 * per line, stored as one nullable text column so the list search can match
 * it with the same case-insensitive substring clause as the name.
 *
 * The output is the normalised text — `splitSearchAliases`'s aliases joined
 * by `\n` — or `""` when there are none, the metadata layer's "no text"
 * that the write turns into `null`. Too many aliases is `searchAliasesCount`;
 * one too long is `searchAliasTooLong`.
 *
 * Dropping an alias equal to the record's own name is not done here: it
 * needs the name, so it belongs to the create/update schema (SPEC-041 T2).
 */
export default function searchAliasesValidator() {
  return z.preprocess(
    (raw) => (raw === null ? "" : raw),
    z
      .string()
      .transform(splitSearchAliases)
      .pipe(
        z
          .array(
            z
              .string()
              .max(SEARCH_ALIAS_MAX_LENGTH, { message: "searchAliasTooLong" })
          )
          .max(SEARCH_ALIASES_MAX_COUNT, { message: "searchAliasesCount" })
      )
      .transform((aliases) => aliases.join("\n"))
      .optional()
  );
}
