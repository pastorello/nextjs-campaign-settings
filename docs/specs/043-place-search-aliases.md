# SPEC-043: Search aliases for places

- **Status:** Shipped 2026-12-17 — agreed the same day as SPEC-041's follow-up (its §9 decision 3), with the DM's standing go-ahead to decide the details along SPEC-041's lines; T1–T4 in #525, #526 and #527
- **Date:** 2026-12-17
- **Phase:** 5
- **Related:** [SPEC-041](./041-search-aliases.md) (aliases for the sixteen catalogue domains; every rule here is its rule) · [ADR-0029](../adr/0029-search-aliases-as-one-text-column.md) (one nullable text column, one alias per line) · [SPEC-011](./011-cross-entity-search.md) (cross-entity search; places are its `searchPlacesByTitle` group) · [SPEC-038](./038-remaining-design-critique-fixes.md) §5.6 (the map's side list and its filter) · [SPEC-022](./022-accounts-roles-and-party-visibility.md) (what a player may see) · [SPEC-033](./033-export.md) (export and import) · TD-104 (`ZoneEditPanel`, `zoneMeta`)

---

## 1. Problem

SPEC-041 let a spell, an NPC or a faction carry other names, so "Fireball" finds "Palla di fuoco". Places were left out on purpose, because they are not a metadata-layer domain: a place is a `zone` row, edited from the map's "Modifica" panel and searched by its own reader.

So the gap SPEC-041 closed elsewhere is still open on the map. A city that the players call by its old name, a region with a name in another tongue ("Kang" and "Regno di Kang"), a dungeon nicknamed by the party: each is one place with several names in use, and search knows only the title. Typing the other name into the cross-entity search, the record-link picker or the map's own place list finds nothing.

## 2. Goal

A place can carry a few extra names, and every place-name search that matches its title also matches those names.

## 3. Non-goals

- **Everything SPEC-041 §3 rules out still holds:** no translation, no pre-filled catalogue, no fuzzy matching or accent folding, descriptions stay unsearched, no alias column or filter on any list.
- **Landmarks (`poi`) get no aliases.** No search finds a landmark by its title today (cross-entity search covers `zone` only, SPEC-011 §5), so there is nothing for an alias to extend. The map's side list does show landmarks; they keep matching by title alone.
- **Not on the create forms.** "Crea luogo" (`CreatePlaceForm`) and the world's first place (`CreateWorldForm`) stay name-first: a place is created in the middle of map work, and the aliases are added afterwards from "Modifica", like the description and the picture today.
- **No new search surface.** The context menu's pool of unplaced places and the location pickers (`AssignLocationModal`, `LocationFilterControl`) keep matching by title: they are selection lists in the DM's working flow, not "find this place by the name I know".
- **No ADR.** The storage decision is ADR-0029's, applied to one more table.

## 4. User stories

- As a DM, I want to give "Regno di Kang" the alias "Kang" so that the search finds the region whichever name I type.
- As a DM, I want to see why a place turned up in the search when its title does not contain what I typed.
- As a DM, I want the map's place list to filter by a place's other names too, so that I find it on the map in one go.
- As a player, I want to find a place I can see by the name the party uses for it.

## 5. Behaviour

### 5.1 Editing

`ZoneEditPanel` ("Modifica" in the place popover) gains the same **"Altri nomi" / "Other names"** box SPEC-041 gave the catalogue forms, with the same label, placeholder and help text, right after the name. One alias per line, normalised on save exactly as SPEC-041 §5.1: trimmed, blank lines dropped, case-insensitive repeats dropped keeping the first, and a line equal to the place's title (any case) dropped. No aliases is stored as `NULL`.

### 5.2 Showing

In the place popover, under the title, a place with aliases shows the same line as a record page: "Noto anche come: Kang, Il Regno" / "Also known as: …", through the shared `AlsoKnownAs` component. A place without shows nothing. Players see it too (§5.5).

### 5.3 Searching

Wherever a place is found by its title, it is also found by any of its aliases, with the same case-insensitive substring match:

1. **Cross-entity search** (SPEC-011), through `searchPlacesByTitle`.
2. **The record-link picker**, which calls cross-entity search.
3. **The map's side list filter** (SPEC-038 §5.6), for the positioned places on the map in view. Landmarks and the unplaced pool beneath it keep matching by title.

A place matching on title and alias appears once. In cross-entity search and the record-link picker, a place whose title does not contain the term but an alias does shows the first matching alias beside its title, "Regno di Kang · _Kang_", through the shared `MatchedAliasHint`. The map's side list shows titles only, as the catalogue lists do.

### 5.4 Players

As SPEC-041 §5.5: an alias is treated like the title. A player who may see a place (its campaign's revealed tree, SPEC-022 T8c) sees its aliases and finds it by them; a player who may not see the place finds nothing by an alias either.

### 5.5 Export and import

The setting export writes `searchAliases` in each place's row of `data/places.json` and, when there are any, an "Altri nomi" fact line on the place's Markdown page. The import restores them through the same validator as the panel. An archive written before this ships has no `searchAliases` key on its places, and imports them with none.

**Edge cases**

| Situation                                                | Expected behaviour                                                  |
| -------------------------------------------------------- | ------------------------------------------------------------------- |
| No aliases (every existing place)                        | Behaves exactly as today; the popover shows no "also known as" line |
| Only blank lines typed                                   | Saved as no aliases                                                 |
| An alias equal to the title (any case)                   | Dropped on save                                                     |
| The title changed in the same save to equal an old alias | That alias is dropped: the comparison is with the title being saved |
| An alias over 100 characters, or more than 20            | Field-level error in the panel's summary; nothing is saved          |
| A term matching title and alias                          | One result, shown by title with no hint                             |
| A player searches an alias of a place they cannot see    | Nothing, as for the title                                           |
| An older archive without the key                         | Imports; its places have no aliases                                 |

## 6. Data model changes

One nullable column on `zone`, as ADR-0029 decided for the other sixteen tables:

```prisma
model zone {
  // …
  searchAliases String? @map("searchAliases")
}
```

- Backfill: none. Every existing place starts with no aliases.
- Reversible: drop the column.
- The migration's timestamp goes after the newest one on `main` when it lands (memory of SPEC-041: parallel threads move `main` fast).

## 7. Metadata changes

`zoneMeta` (the bespoke panel's `PageMeta` record, TD-104) gains `searchAliases`, and `ZoneMetaField` its key. It is the shared declaration from `pageMetaFields.ts`, reused as it is — same validator, label, placeholder and help keys, same `getDatum` — not restated, so a place's aliases and a spell's cannot drift apart. No new catalogue keys.

## 8. Acceptance criteria

- [x] "Modifica" saves one alias per line, normalised as §5.1, and drops one equal to the title being saved — `updateZoneDetails.test.ts`, `ZoneEditPanel.test.tsx`
- [x] An alias over 100 characters, or a 21st, is rejected with a field-level error and nothing is saved — `updateZoneDetails.test.ts`, `ZoneEditPanel.test.tsx`
- [x] The popover shows "Noto anche come: …" only for a place with aliases, in both locales — `PlacePopover.test.tsx`, story `OtherNames`; the locales are SPEC-041's `AlsoKnownAs` keys
- [x] Cross-entity search finds a place titled "Regno delle Brume" by its alias "Kang" when "kang" is typed, and shows the hint; searching "brume" shows none — `searchAllDomains.test.ts`
- [x] The record-link picker finds the place by its alias — it calls cross-entity search (`RecordLinkPicker.test.tsx`, SPEC-041)
- [x] The map's side list filter finds a positioned place by its alias — `MapPlaceList.test.tsx`
- [x] A player finds a visible place by its alias and does not find a hidden one by it — `searchPlacesByTitle.test.ts`: the scope's `id: { in }` sits beside the alias clause
- [x] Export writes the aliases to `data/places.json` and the Markdown; importing restores them; an archive without the key imports with none — `readSettingArchive.test.ts`, `writeSetting.test.ts`, `renderPlaceMarkdown.test.ts`
- [x] `updateZoneDetails` still rejects an unauthenticated request (no new action) — `updateZoneDetails.test.ts`
- [x] `searchIgnoresMarkup.test.ts` still passes — now pins title and aliases as the only searched columns
- [x] Coverage has not dropped — CI's `test-report` thresholds

## 9. Implementation plan

**Decisions (2026-12-17)** — taken in the thread under the DM's standing instruction to proceed alone, following SPEC-041's agreed answers:

1. Storage, matching and visibility are SPEC-041's (ADR-0029; visible to players).
2. Places only, not landmarks; edited from "Modifica", not the create forms (§3).
3. The map's side list filter is in scope; the unplaced pool and the location pickers are not (§3).

**Files touched, in order**

| #   | File                                                                                                                          | Change                                                                                                                            |
| --- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `prisma/schema.prisma`, `prisma/migrations/<ts>_spec043_place_search_aliases/`                                                | `searchAliases String?` on `zone`; one `ADD COLUMN`                                                                               |
| 2   | `ZoneMetaField.ts`, `zoneMeta.ts`                                                                                             | The shared `searchAliases` meta under the zone's record                                                                           |
| 3   | `app/lib/data/maps/updateZoneDetails.ts` (+ test)                                                                             | Validate `searchAliases`; write it through `aliasesWithoutName(text, title)`. Optional key like `imageId`: absent leaves it alone |
| 4   | `app/ui/geography/ZoneEditPanel.tsx` (+ story, test), `WorldMap.tsx`                                                          | The textarea after the name, seeded from the stored aliases; `onSaved` hands the new value back                                   |
| 5   | `fetchPlaceChildren.ts`, `useNavigableChildren.ts`, `PlacePopover.tsx`, `MapPlaceList.tsx`, `WorldMap.tsx` (+ tests, stories) | Carry `searchAliases` on `NavigableChild`; `AlsoKnownAs` under the popover title; the side list matches a place's aliases         |
| 6   | `searchPlacesByTitle.ts`, `searchAllDomains.ts` (+ tests)                                                                     | `OR: [title, searchAliases]` inside the player's scope; return the aliases; set `matchedAlias` on the place results               |
| 7   | `archiveExtras.ts` (`PLACE_FIELDS`), `importRowSchemas.ts`, `writeSetting.ts`, `renderPlaceMarkdown.ts` (+ tests)             | The column through export and import; the Markdown fact line                                                                      |

**Risks**

- **`updateZoneDetails` is a whole-form save** (its comment). Making `searchAliases` required would break any caller that does not send it; it is optional, like `imageId`, and the panel always sends it.
- **The scope clause.** `searchPlacesByTitle` adds a player's scope as `id: { in }`, not an `OR`, so a top-level `OR` is safe there; it is nested under `AND` anyway, as in `getQuery`, so a later scope `OR` cannot replace it.
- **`NavigableChild` is built in more than one place** (fetch, optimistic creates, stories): every construction needs the new field; the type makes a miss a compile error.

**Open questions**

- None.

## 10. Task breakdown

- [x] **T1** — Column, `zoneMeta` field, `updateZoneDetails` and the panel's "Altri nomi" box _(test: the action saves normalised aliases, drops the title, rejects the limits; the panel sends and re-seeds them; migration validates)_ — done: the shared meta moved into `app/lib/config/searchAliases/searchAliasesMeta.ts`, composed by both `pageMetaFields` and `zoneMeta`; `updateZoneDetails` takes an optional `searchAliases` (absent leaves it alone) and drops one equal to the title being saved through `aliasesWithoutName`. `PlaceChild` and `NavigableChild` carry the field, so the panel is seeded from it and T2 can show it
- [x] **T2** — The popover's "Noto anche come" and the side list's alias filter _(test: popover shows the line only with aliases; side list matches by alias)_ — done: `PlacePopover` draws the shared `AlsoKnownAs` under the title for a zone target; `MapPlaceListItem` gains `aliases` (split from `NavigableChild.searchAliases` in `WorldMap`), matched by the filter and never shown
- [x] **T3** — Cross-entity search and the picker find a place by alias, with the hint; close the spec _(test: `searchPlacesByTitle` where and scope; `searchAllDomains` hint present/absent)_ — done: `searchPlacesByTitle` matches `OR: [title, searchAliases]` nested under `AND` and returns the aliases; `searchAllDomains` reduces place rows through the same `pickIdName` as the catalogues, so `matchedAlias` is set the same way. `searchIgnoresMarkup.test.ts` now pins both columns
- [x] **T4** — Export and import _(test: round-trip; an archive without the key imports with none; Markdown line)_ — done early, in T1's PR: `archiveExtras.test.ts` pins `PLACE_FIELDS` to every `zone` column, so the column could not land without it. `placeRowSchema` reads the key through the panel's validator (absent in an older archive), `writeSetting` writes it as `updateZoneDetails` does, and `renderPlaceMarkdown` adds the "Altri nomi" fact line. The spec closes with T3

## 11. Outcome

Shipped on 2026-12-17, the day it was agreed, in three PRs after the spec (#524):

- **T1 + T4 (#525) — storage, editing, export.** `zone.searchAliases`; the shared meta moved to `app/lib/config/searchAliases/searchAliasesMeta.ts` so `zoneMeta` composes it; `updateZoneDetails` and "Modifica" write it; the archive carries it. T4 came early because `archiveExtras.test.ts` pins `PLACE_FIELDS` to every `zone` column.
- **T2 (#526) — showing.** "Noto anche come" in the place popover; the map's side list filter matches aliases.
- **T3 (#527) — searching.** Cross-entity search and the record-link picker find a place by an alias and show the hint.

Deviations: none from the behaviour above. Landmarks, the create forms, the unplaced pool and the location pickers stay on titles only (§3).
