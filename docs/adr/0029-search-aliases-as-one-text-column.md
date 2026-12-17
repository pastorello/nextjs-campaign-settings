# ADR-0029: Search aliases as one nullable text column, one alias per line

- **Status:** Accepted
- **Date:** 2026-12-17
- **Deciders:** Maintainer (DM), who chose this option among the four SPEC-041 §9 questions on 2026-12-17
- **Related:** [SPEC-041](../specs/041-search-aliases.md), [ADR-0006](./0006-bilingual-ui.md) (which first sketched the field as a string array), `app/lib/data/getQuery.ts`, `app/lib/utils/validators/searchAliasesValidator.ts`

## Context

SPEC-041 gives sixteen domains a list of other names — "Fireball" on "Palla di fuoco" — that every name search also matches. ADR-0006 and the ROADMAP named the field "one nullable string array per entity", but neither weighed how it would be searched.

How it must be searched is fixed by the spec: exactly as a name is today, a case-insensitive substring (`getQuery`'s `{ contains, mode: "insensitive" }`), so "fireb" finds Fireball. Prisma's operators on a scalar list are `has`, `hasSome`, `hasEvery` and `isEmpty` — whole-element, case-sensitive equality. None of them does a substring, and none ignores case.

## Decision

We will store a record's aliases in one nullable `TEXT` column, `searchAliases`, holding one alias per line, normalised on write by `searchAliasesValidator` (trimmed, blank lines and case-insensitive repeats dropped, at most 20 aliases of at most 100 characters). Search matches it with the same `contains` / `insensitive` clause as the name. No aliases is `NULL`.

## Alternatives considered

### `String[]` (`text[]`), matched with `has` / `hasSome`

The more honest type, and what ADR-0006 sketched. Rejected because it cannot meet the spec's matching: "fireb" would not find Fireball, and "fireball" would not find "Fireball" unless every alias were also stored lower-cased, which loses the DM's spelling for display. It would also need a new list-of-strings form control, where the text column reuses the existing textarea.

### `String[]`, matched with raw SQL

`EXISTS (SELECT 1 FROM unnest("searchAliases") a WHERE a ILIKE '%' || $1 || '%')` meets the spec. Rejected because `getQuery` builds every list's `where` as a Prisma object for sixteen domains and their counts; a raw fragment there means either `$queryRaw` for every list page or a second query to collect matching ids first. Both are a larger change to the most string-keyed, least compiler-protected part of the code (CLAUDE.md, the TD-19 near-miss) than the feature is worth.

### A generated, lower-cased shadow column

A `text[]` for the data plus a generated `TEXT` column for search. Rejected: Prisma does not model generated columns, so every write would have to know to leave one field alone, and the two-column shape is exactly the "shadow column" machinery SPEC-019 T6 closed without.

## Consequences

**Positive**

- Search needs one `OR` beside the existing name clause, through the same Prisma `where` the list and its count already share (TD-12).
- The form uses the existing textarea; the export carries the text as it is.

**Negative**

- "One alias per line" is a convention the validator enforces, not the column's type. Anything that writes the column outside the validator (raw SQL, a hand-edited import) can store unnormalised text; it still searches correctly, it only displays less tidily.
- A substring can match across a line break only if the term itself contains one, which a search box never sends; so aliases never match "across" each other in practice.

**Neutral / follow-up work**

- Dropping an alias equal to the record's name needs the name, so it lives in the create/update schema (SPEC-041 T2), not in the field's validator.
- No index on the column: the name has none either, and the tables are small. Revisit with the name if a list grows by an order of magnitude.

## Revisit when

A search needs per-alias structure the text cannot give — ranking by which alias matched, a language per alias, or matching an alias exactly rather than as a substring.
