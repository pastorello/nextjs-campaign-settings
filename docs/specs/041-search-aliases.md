# SPEC-041: Search aliases — "Fireball" finds "Palla di fuoco"

- **Status:** Shipped 2026-12-17 — agreed the same day (the DM accepted all four §9 recommendations); T1–T6 in #503, #516, #519, #520, #522 and #523
- **Date:** 2026-12-17
- **Phase:** 5
- **Related:** [ADR-0006](../adr/0006-bilingual-ui.md) (the rejected translation column, and the alias field it names instead) · [SPEC-011](./011-cross-entity-search.md) (cross-entity search) · [SPEC-019](./019-formatted-text.md) T6 / `searchIgnoresMarkup.test.ts` (search reads names, never descriptions) · [SPEC-022](./022-accounts-roles-and-party-visibility.md) (what a player may see) · [SPEC-033](./033-export.md) (export and import, metadata-driven) · [ADR-0003](../adr/0003-metadata-driven-domain-configuration.md) · ROADMAP Phase 5, "`searchAliases`"

---

## 1. Problem

A record is found by its name and only by its name. The DM writes the setting in Italian, so the spell is "Palla di fuoco" — but at the table half the group knows it as "Fireball", from the English books, a video or another app. Typing "Fireball" into the list's search box or the cross-entity search finds nothing, and the DM has to remember, or guess, the Italian name.

The same gap exists inside the world: an NPC with a nickname or a second identity ("il Mercante Grigio"), a deity with an epithet, a faction known by an older name. Each is one record with several names people actually use, and search knows only one.

ADR-0006 rejected a translation column for every name (§"Translating campaign content") and named the cheaper answer: a list of extra names per record, used only for finding it.

## 2. Goal

Every searchable record can carry a few extra names, and every search that matches a record's name also matches those names.

## 3. Non-goals

- **Not a translation.** An alias is never shown _in place of_ the name, in any locale. The UI's language does not change which name a record displays.
- **No pre-filled alias catalogue.** The app ships no English↔Italian table of SRD names, and the seed gains none. The DM types the aliases they need. (A bulk list would also be rules-adjacent content the public repo deliberately does not carry — CLAUDE.md, 2026-09-11.)
- **Descriptions stay unsearched.** Aliases extend _name_ search only; SPEC-019 T6's rule that no free-text search reads a formatted column is unchanged.
- **No fuzzy matching, no accent folding, no ranking.** An alias matches exactly as a name does today: case-insensitive substring. "Palla di fuoco" vs "Palla di Fuoco" works; "fireball" vs "fire-ball" does not.
- **Places are not in this spec.** A place is searched by `zone.title` through its own reader (`searchPlacesByTitle`) and edited through the map's panels, not a metadata form. Adding aliases there is a second, separate change; see §9 open question 3.
- **Campaign material stays out of search** (AGENT_WORKFLOW, "Scope"): campaigns, adventures, scenes and loot get no aliases.
- **No alias column on list pages, and no filter by alias.** The search box is the only way an alias is used.

## 4. User stories

- As a DM, I want to add "Fireball" to "Palla di fuoco" so that a player who asks for Fireball gets it from the search box in one go.
- As a DM, I want an NPC's nickname to find the NPC, so that I do not need to remember which name I filed them under.
- As a DM, I want to see, in the search results, _why_ a record matched when its name does not contain what I typed, so that "Palla di fuoco" appearing for "fireball" does not look like a bug.
- As a player, I want to find a spell by the name I know, on the pages I am allowed to read.

## 5. Behaviour

### 5.1 Editing

Every domain in §5.4 gains one field, **"Altri nomi" / "Other names"**, in the form's main section after the name. It is a plain multi-line text box: **one alias per line**. Its help text says what it is for ("Nomi alternativi con cui cercare questo elemento, uno per riga — per esempio il nome inglese") and that aliases are visible to whoever can see the record (§5.5).

On save, the lines are normalised: each is trimmed, empty lines are dropped, and duplicates — compared case-insensitively, and including a line equal to the record's own name — are dropped, keeping the first. The record page shows what remains, in the order written.

### 5.2 Showing

On a record's page, when it has aliases, a short line under the title reads "Noto anche come: Fireball, Boule de feu" / "Also known as: …". A record with none shows nothing — no empty label.

### 5.3 Searching

Wherever a record is found by its name today, it is also found by any of its aliases, with the same matching (case-insensitive substring):

1. **The list page's search box** (the `query` parameter every list runs through `getQuery`).
2. **Cross-entity search** (SPEC-011), which calls the same readers.
3. **The record-link picker** in the formatted-text editor, which calls cross-entity search.

A record that matches on its name and on an alias appears once. Ordering is unchanged (by name, as today).

In **cross-entity search** and the **record-link picker**, a record whose _name_ does not contain the term, but an alias does, shows the first matching alias beside its name — "Palla di fuoco · _Fireball_" — so the match explains itself. On list pages the table is unchanged.

### 5.4 Which domains

Every domain cross-entity search covers today except places: spells, magic items, NPCs, deities, factions, and the eleven Daggerheart catalogues (domains, domain cards, classes, subclasses, ancestries, communities, adversaries, environments, weapons, armor, loot).

### 5.5 Players

An alias is treated like the name: a player who may see a record (SPEC-022) sees its aliases on its page and can find it by them; a player who may not see the record finds nothing, alias or not. There is no DM-only alias. The help text is the guard against a DM writing a secret ("il re in incognito") as an alias — see §9 open question 2.

### 5.6 Export and import

The setting export (SPEC-033) writes the aliases in each record's JSON and as an "Altri nomi" line in its Markdown; the import restores them through the same validator as the form. An export made before this ships has no aliases and imports as records with none.

**Edge cases**

| Situation                                              | Expected behaviour                                                      |
| ------------------------------------------------------ | ----------------------------------------------------------------------- |
| No aliases (every existing record)                     | Behaves exactly as today; the record page shows no "also known as" line |
| Only blank lines typed                                 | Saved as no aliases                                                     |
| An alias equal to the name (any case)                  | Dropped on save                                                         |
| The same alias twice, different case                   | The first is kept                                                       |
| An alias over 100 characters, or more than 20          | Field-level validation error; nothing is saved                          |
| Two records share an alias                             | Both are found, as two records sharing a word in their names are today  |
| A term matching both name and alias                    | One result, shown by name with no alias hint                            |
| A term matching several aliases of one record          | One result; the hint shows the first matching alias in written order    |
| A player searches an alias of a record they cannot see | Nothing, as for the name                                                |
| A term spanning two aliases                            | Nothing — each alias is matched alone                                   |

## 6. Data model changes

One new column on each of the 16 tables in §5.4. No backfill: every existing row starts with no aliases. Reversible by dropping the columns.

The storage shape is the one real decision here, and it is §9 open question 1. In short: the ROADMAP and ADR-0006 sketched a string array, but Prisma cannot match a case-insensitive _substring_ inside array elements (`has` / `hasSome` are exact, case-sensitive matches), so an array means either exact-alias-only matching or raw SQL in `getQuery`. The recommended shape is a nullable text column holding one alias per line, matched with the same `contains` / `insensitive` clause as the name:

```prisma
// proposed — on each of the 16 models
searchAliases String? @map("searchAliases")
```

`getQuery`'s free-text clause becomes an `OR` of the name and the aliases, for the domains that have the column.

## 7. Metadata changes

One shared `PageMeta`, `searchAliases`, declared once in `pageMetaFields.ts` beside the other common fields (`name`, `description`) and added to each §5.4 domain's form fields in `pagesConfig.ts`:

- `fieldType: FieldType.string`, `controlType: ControlType.Textarea`
- `validator`: a Zod schema that normalises the lines as in §5.1, then enforces at most 20 aliases of at most 100 characters each
- `getDatum`: the aliases joined with ", " (the record page's "also known as" line, and the export's Markdown)
- label, placeholder and help keys in both `messages/it.json` and `messages/en.json`
- not `dmOnly`

Which domains carry it must be readable by `getQuery` without a hand-written list in the query code: the plan should derive it from the page's enabled fields.

## 8. Acceptance criteria

- [x] On every §5.4 domain's form, "Altri nomi" saves one alias per line, normalised as in §5.1 — `withSearchAliasesResolved.test.ts`, `createFaction`/`updateFaction` tests
- [x] The list search box finds a spell named "Palla di fuoco" by "fireball", "FIREBALL" and "fireb" — `e2e/alias-search.spec.ts`, `aliasSearch.test.ts`
- [x] Cross-entity search finds it by "fireball" and shows "Fireball" beside its name; searching "palla" shows no alias hint — `searchAllDomains.test.ts`, `CrossEntitySearchResults.test.tsx`
- [x] The record-link picker finds it by "fireball" — `RecordLinkPicker.test.tsx` (it calls cross-entity search)
- [x] A record matching on name and alias appears once — one `findMany` with the `OR` inside its `where` (`getQuery.test.ts`), so a row cannot repeat
- [x] The record page shows "Noto anche come: …" only when there are aliases, in both locales — `AlsoKnownAs.test.tsx`, `alsoKnownAsCoverage.test.ts`, the e2e
- [x] A player finds a visible record by its alias and does not find a DM-only one by its alias — `aliasSearch.test.ts`
- [x] A domain without the field (places, campaign material) is searched exactly as before — `getQuery.test.ts`, `aliasSearch.test.ts` (treasures)
- [x] An alias over 100 characters, or a 21st alias, is rejected with a field-level error — `searchAliasesValidator.test.ts`
- [x] Export writes aliases to JSON and Markdown; importing that export restores them; an older export imports with none — `readSettingArchive.test.ts`, `writeSetting.test.ts`
- [x] Every new mutation path rejects an unauthenticated request (it rides the existing create/update actions) — no new action was added
- [x] `searchIgnoresMarkup.test.ts` still passes: no description is searched
- [x] Coverage has not dropped — CI's `test-report` thresholds

## 9. Implementation plan

**Decisions (the DM, 2026-12-17 — every recommendation accepted)**

1. **Storage: a nullable text column, one alias per line.** Not `String[]`: Prisma's `has` / `hasSome` are exact, case-sensitive matches, so an array would mean either losing substring matching ("fireb" not finding Fireball) or raw SQL in `getQuery`, plus a new list-of-strings control. The validator, not the type, enforces "one per line".
2. **Aliases are visible to players**, like the name; the field's help text warns against writing secrets there.
3. **Places are a follow-up spec**, once this one has shipped.
4. **All sixteen domains in §5.4.**

**Files touched, in order**

| #   | File                                                                                                       | Change                                                                                                                                                                                                                                                                              |
| --- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `prisma/schema.prisma`, `prisma/migrations/<ts>_spec041_search_aliases/`                                   | `searchAliases String?` on the 16 models; one migration of 16 `ADD COLUMN`s, nullable, no default, no backfill                                                                                                                                                                      |
| 2   | `app/lib/utils/validators/searchAliasesValidator.ts` (+ test)                                              | The §5.1 normalisation (trim, drop blanks, case-insensitive dedupe) and the 20 × 100 limits; returns `null` for no aliases. Dropping an alias equal to the name needs the name, so it runs where both are known (the create/update schema's refinement), not in the field validator |
| 3   | `app/lib/config/pageMetaFields.ts`, `messages/{it,en}.json`                                                | The shared `searchAliases` `PageMeta` (§7), with label, placeholder and help keys in both catalogues                                                                                                                                                                                |
| 4   | `app/lib/config/pagesConfig.ts`                                                                            | The field in each of the 16 domains' form layouts, after the name; a `hasSearchAliases(page)` helper derived from those layouts, so no second hand-written list exists                                                                                                              |
| 5   | `app/lib/data/getQuery.ts` (+ test), the 16 `fetchFiltered*` and their count functions                     | An opt-in `searchAliases` flag: when set, the `query` clause becomes `OR: [{ name: contains }, { searchAliases: contains }]`. Each reader passes `hasSearchAliases(page)`. **Not** added to `queryFields`, which would make it an equality filter in the URL                        |
| 6   | `app/lib/data/search/searchAllDomains.ts` (+ test), `app/ui/search/CrossEntitySearchResults.tsx` (+ story) | `SearchResultItem` gains `matchedAlias?`: set when the name does not contain the term and an alias does (first in written order). The results view and the record-link picker render it beside the name                                                                             |
| 7   | The record detail views of the 16 domains                                                                  | The "Noto anche come" line under the title, through the meta's `getDatum`; nothing when empty                                                                                                                                                                                       |
| 8   | `app/lib/export/buildSettingArchive.ts`, `app/lib/data/import/*` (tests)                                   | Confirm the metadata-driven export and import carry the field; add the round-trip and the "older export has no aliases" tests                                                                                                                                                       |

**Risks**

- **`getQuery`'s `name` literal is the exact line TD-19 nearly broke** (CLAUDE.md). The `OR` must keep `name` matching on every domain, with and without aliases; `getQuery.test.ts` pins both.
- **The count and the list must agree** (TD-12): both go through the same `getQuery` call with the same flag, and a test asserts a count that matches only by alias.
- **`pageMetaFields` is one flat namespace**: `searchAliases` must be added to `SharedMetaField`, or `DomainMetaPairs` will flag it as a collision.
- **A player's search** already goes through the readers' visibility scope; the alias `OR` sits inside the same `where`, so it cannot widen what a player sees — a test pins it.
- **Sixteen form layouts and detail views** make T3–T4 and T7 wide but shallow: mechanical work, to be flagged for a cheaper model before starting (AGENT_WORKFLOW, "Session hygiene").

**Open questions**

- None left from the DM. Where each detail view puts its title is checked per domain in T7; if one has no natural slot, it is raised then rather than guessed.

## 10. Task breakdown

- [x] **T1** — ADR-0029 (alias storage: a text column over `String[]`, decision 1 above, superseding the array sketched in ADR-0006 and the ROADMAP), then the migration, schema and the shared validator _(test: validator unit tests for every §5.1 rule and both limits; `prisma validate`)_
- [x] **T2** — `searchAliases` `PageMeta`, catalogue keys, the field in the 16 form layouts and `hasSearchAliases` _(test: `pageMetaFields`/`pagesConfig` invariants; a create/update with aliases saves the normalised text, and drops one equal to the name)_ — done: the drop runs on the whole payload in `withSearchAliasesResolved`, and an update posting only the aliases compares them with the stored name (`dropAliasEqualToStoredName`); no aliases is stored as `null`. The help text needed a new `PageMeta.helpKey`, rendered by `TextareaInput`
- [x] **T3** — `getQuery` alias `OR` and the 16 readers and counts _(test: `getQuery` builds the `OR` only when flagged; "fireball" finds "Palla di fuoco" in list and count; a player does not find a hidden record by alias)_ — done: `getQuery`'s third argument is now an options object (`{ itemsPerPage, searchAliases }`) and `getItemsCount`'s optional tail is one too (`{ applyWhere, scopeWhere, searchAliases }`); each reader and count passes `hasSearchAliases(PageType.X)`. The `OR` is nested as `AND: [{ OR: [name, searchAliases] }]`, not top-level, because `buildLocationWhere` spreads its own `OR` into a player's where and would have replaced it. `aliasSearch.test.ts` runs the 16 readers and counts and evaluates their `where` as Postgres would; `e2e/alias-search.spec.ts` covers the real list. Cross-entity search and the link picker already find by alias through the readers; their hint is T4.
- [x] **T4** — `matchedAlias` in cross-entity search and the record-link picker _(test: hint present for an alias-only match, absent when the name matches; story for the results row)_ — done: `matchedAlias(term, name, searchAliases)` in `app/lib/utils/search/` mirrors `getQuery`'s clause (case-insensitive substring, one alias at a time, first in written order) and `searchAllDomains` sets it on each catalogue's result; places have no aliases yet. Both views draw it through `MatchedAliasHint` ("· _Fireball_", read as "trovato come Fireball"); the search page's link keeps the bare name as its accessible name.
- [x] **T5** — "Noto anche come" on the 16 detail views _(test: shown with aliases in both locales, absent without; e2e on one spell)_ — done: one `AlsoKnownAs` component draws the line from the meta's `getDatum` and nothing when empty. The five 5e rows pass `aliases` to `LibraryRow`, which draws it as the expanded card's first line; the Daggerheart views draw it under their own title — `StatBlockView` (adversaries, environments, weapons, armor, loot) and `HeritageCardView` (ancestries, communities) take an `aliases` prop, and the domain header, domain card, class page (as `PageHeader`'s subtitle) and subclass section draw it directly, so the card grid and the row view agree. The 16 domain interfaces gained `searchAliases?`. `alsoKnownAsCoverage.test.ts` scans that every aliased domain's view passes the field
- [x] **T6** — Export/import round-trip _(test: aliases survive export → import; an export without the field imports with none)_ — done: the metadata-driven export and import already carried the field (it is in each page's fields, so `exportFields`, `toRecordJson` and `parseRecordRow` pick it up). One change: `renderRecordMarkdown` wrote it as a multi-line block, like any plain-text box; a `Textarea` whose meta declares a `getDatum` is now a one-line fact through it, so the Markdown reads "Altri nomi: Fireball, Boule de feu" as §5.6 says. Tests: the round-trip, the form's normalisation and limit on import, and an archive without the key importing as `null`

## 11. Outcome

Shipped on 2026-12-17, the day it was agreed, in six PRs, one per task:

- **T1 (#503) — storage.** ADR-0029: one nullable text column per domain, one alias per line, over `String[]`. One migration of 16 `ADD COLUMN`s, and `searchAliasesValidator` with `splitSearchAliases`.
- **T2 (#516) — the field.** The shared `searchAliases` `PageMeta` with a new `helpKey`, the field after the name in the 16 forms, and `hasSearchAliases(page)` derived from the page's fields. The alias equal to the name is dropped where both are known (`withSearchAliasesResolved`, and `dropAliasEqualToStoredName` for an update without the name).
- **T3 (#519) — list search.** `getQuery` takes an options object and nests the alias `OR` under `AND`, so a player's location `OR` cannot replace it. The 16 readers and counts pass the flag.
- **T4 (#520) — the hint.** `matchedAlias` and `MatchedAliasHint` in cross-entity search and the record-link picker.
- **T5 (#522) — "Noto anche come".** One `AlsoKnownAs` line under the title on every view of the 16 domains: the 5e rows through `LibraryRow`, the Daggerheart views through `StatBlockView`, `HeritageCardView` and their own headers. Both the card grid and the row view show it.
- **T6 (#523) — export and import.** Already carried by the metadata layer. The only change is that the Markdown writes the aliases as one line.

Deviations and things left out:

- On a 5e row the line is the expanded card's first line, not part of the collapsed row. Inside the row's button it would have joined the button's accessible name.
- Places have no aliases. §9 decision 3 leaves them to a follow-up spec, which is not yet written. The ROADMAP keeps it.
