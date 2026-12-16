# SPEC-038: The design-critique fixes SPEC-037 left

- **Status:** Shipped 2026-12-16 — drafted 2026-12-14; the DM answered the last open question (§10.2) and said go the same day. T1 shipped 2026-12-15, T2 to T6 2026-12-16.
- **Date:** 2026-12-14
- **Phase:** 5 (`docs/ROADMAP.md`, "A design system" — the second follow-up to SPEC-035)
- **Related:** [SPEC-037](./037-navigation-and-page-structure.md), [SPEC-035](./035-design-system.md), [ADR-0022](../adr/0022-semantic-colour-tokens-in-theme.md), [SPEC-011](./011-cross-entity-search.md) (search), [SPEC-032](./032-several-campaigns-in-one-system.md) (campaign list), [SPEC-014](./014-calendar-and-timeline.md) / [SPEC-036](./036-campaign-current-day.md) (calendars), [SPEC-022](./022-accounts-roles-and-party-visibility.md) (accounts)

---

## 1. Problem

The design critique of all 70 routes ([Hellshgaz — critica del design di tutte le pagine](https://claude.ai/artifact/7dxHypD8NYvNQLfW27UGHt), 2026-12-11) and its mockups ([Hellshgaz — mockup del redesign](https://claude.ai/artifact/5GxdmQnFeDSJS5qPrBBy1W)) listed more than SPEC-037 took on. SPEC-037 shipped the header, the list toolbar, the sectioned forms, the empty states and five bespoke pages; what is still true for a DM using the app today:

- **Small text is hard to read.** 57 `text-xs` (12px) uses in 34 components: form hints, row subtitles, metadata, the calendar's day cells. EB Garamond's low x-height makes 12px uncomfortable, and the critique set 14px as the floor.
- **Some controls are still the browser's.** The calendar's "today" panel, the world-date input and the date-system toggle use native `<select>`s while every other form uses the styled `Select`; "Crea il tuo mondo" and the map upload show the browser's file input, in English ("Choose File — No file chosen").
- **The compendium's rows disagree.** Spells centre the name, magic items and NPCs align it left with an image, deities centre it inside a 4px frame in the magic colour (purple, red, yellow, orange) that breaks the palette.
- **Search results say nothing.** `/search` is a bulleted list of names under each group: no hint of what a result is beyond its group heading, and no preview.
- **Forms that are used once a month sit open on the page.** The campaign list keeps the "Nuova campagna" form open under the cards; the campaign calendar keeps "Oggi nella campagna" and the world calendar "Luna nuova di riferimento" open above the grid, which also makes the campaign calendar's header tall.
- **The account pages waste or confuse space.** "Il mio account" puts two narrow cards in a column and leaves 60% of the page empty; the accounts table shows four equal outline buttons per row (Modifica, Nuova password, Disattiva, Elimina), with Elimina no different from the rest — the same problem SPEC-037 T4 fixed for every other admin table.
- **Sign-up's title wraps badly.** "Richiedi un account da DM" breaks across lines in its narrow column.
- **Two things the mockups drew are missing.** The overview has no "Modificati di recente" list, and the map with a world has no side list of its places.

## 2. Goal

Every control and text on a dashboard page is the design system's own and at least 14px, the compendium shares one row, and forms used rarely open in a dialog instead of sitting on the page.

## 3. Non-goals

- **No new colours or fonts**, as in SPEC-037. A token is added only if a task cannot be drawn without one, and is flagged to the DM.
- **No change to routes, permissions or the metadata layer.** Which fields a row shows still comes from `pagesConfig.ts`; this spec changes how the row is drawn, not what it holds.
- **Search still matches names and titles only.** The excerpt (§5.3) is read for display; it is never searched (CLAUDE.md, 2026-09-19). Campaign material stays out of search (AGENT_WORKFLOW).
- **The vendored map library is left alone.** `app/modules/maps/components/map/**` and `components/ui/**` are inventory (CLAUDE.md, 2026-07-22); only what the app renders from them is in scope, and §5.1 lists it.
- **No campaign notes field.** The mockup's campaign "Note" tab needs a field a campaign does not have; that is a feature, and the DM left it out on 2026-12-14 (§10).
- **"Modificati di recente" is not an activity log.** It reads `updatedAt` from the records that already carry one; it records nothing new.

## 4. User stories

- As a DM, I want every label and hint readable without leaning in, so that I can prepare a session on a laptop at arm's length.
- As a DM, I want every select and upload to look and speak like the rest of the app, so that nothing reads as broken or foreign.
- As a DM, I want every compendium list to scan the same way, so that I find a spell, an item or a deity with the same eye movement.
- As a DM, I want a search result to tell me what it is and show a line of it, so that I open the right one first.
- As a DM, I want the campaign and calendar pages to show content first and settings behind a button, so that the page is about the campaign, not its forms.
- As a DM, I want "Elimina" on an account to look dangerous, so that I do not hit it instead of "Nuova password".
- As a DM, I want the overview to show what I touched last and the map to list its places, so that I pick up where I left off.

## 5. Behaviour

The reference is the design canvas linked in §1; the artboard for each item is named.

### 5.1 A 14px floor (T1)

No text a user reads on a dashboard, auth or map page is below 14px (`text-sm`); running text stays 16px. Every `text-xs` in `app/ui/**` and in the map module's rendered pieces (`MapContextMenu`, `MapPOIPanel`, `MapErrorBoundary`) becomes `text-sm`, and the layout around it is adjusted where the larger size would wrap or overflow (the month grid's day cells, `DataCard` labels, the stat-block lines, the header's system switch and search). A lint rule in the style of `eslint/rawPaletteClasses.mjs` rejects `text-xs` and `text-[<14px]` outside an allow-list holding only the vendored, unrendered map files, so the floor does not drift back.

### 5.2 The design system's own controls (T2)

- **Selects.** `TodayPanel`'s three selects, `WorldDateInput`'s three and `DateSystemToggle` use the styled `Select` (`app/ui/forms/inputs/Select`). `MapGridConfigPanel`'s native select stays: its comment records why. The header's `SystemSwitcher`, `LocaleSwitcher` and `CampaignSelector`, `SelectButtonery`'s long-group select (SPEC-037 T2), `LocationFilterControl` and `AttachEntityButton` are checked against the same rule and moved too, unless one has a recorded reason to stay native, which the task then writes down beside it.
- **Uploads.** One drop zone, drawn as `ImageInput`'s today (dashed `rule-strong` border, accent on drag-over, a "Scegli un'immagine" button, the file name once chosen, the catalogue's accepted types), is shared by `ImageInput`, `CreateWorldForm` and `MapUploadControl`. `ImageInput` keeps uploading on choice; the world form and the map upload keep the file until their own submit, as now. All copy comes from the catalogues, so the English "Choose File" goes.

Artboards: _Crea il mondo_, _Calendario del mondo_, _Storia del mondo_.

### 5.3 One compendium row, deities and search (T3)

- **One row.** A shared `LibraryRow` draws every public list's row view: a 48px image (or the domain's placeholder), the name left-aligned in Cinzel with the subtitle under it, the metadata right-aligned, a chevron that expands the row's card. Spells, magic items, NPCs, deities, factions, treasures and the Daggerheart lists' row view use it; which fields are the subtitle and the metadata is the domain's choice, read from its existing `PageMeta`s. The card view (SPEC-037 T2's toggle) is unchanged. Artboard: _Incantesimi_.
- **Deities.** The magic colour leaves the card frame: it becomes the portrait's border and a dot beside the magic's name. The card frame is the standard `rule` border. `magicColors.ts` stays allow-listed as content colour (ADR-0022). Artboard: _Religione_.
- **Search results.** Each result is a row: the icon of its domain, the name, the domain's label, and an excerpt — the first ~140 characters of its description as plain text (`richTextToPlainText`), cut at a word, with no excerpt when there is no description. Groups and "Vedi tutti" stay as SPEC-011 §5.4 has them. Artboard: _Cerca_.

### 5.4 Campaign and calendar pages (T4)

- **Campaign list.** The cards come first; "Nuova campagna" is a primary button in the `PageHeader`'s actions that opens `CampaignForm` in a `Modal`. With no campaign, the empty state's action opens the same dialog. Archived campaigns stay below, collapsed. Artboard: _Campagne_.
- **Current day and moon reference.** On the campaign calendar, "Oggi nella campagna" becomes a read-only box (the date in the campaign's date systems, as `TodayWidget` shows it) with an "Imposta data" button that opens `CurrentDayForm` in a dialog. On the world calendar, "Luna nuova di riferimento" becomes the same kind of box with "Imposta data" opening `MoonReferenceForm`. Saving closes the dialog and refreshes the box. This also makes the campaign calendar's header compact, the item SPEC-037 T5 left. Artboards: _Calendario campagna_, _Calendario del mondo_.
- **"Modificati di recente" on the overview** (a DM's only). Under the "Prossima sessione" card, the five records of the route system most recently updated across the searchable domains (the same opt-in list as search, so no campaign material), each as a search-style row with its relative time ("2 ore fa"). Hidden when there is none. Artboard: _Panoramica_.

### 5.5 Accounts and sign-up (T5)

- **Il mio account** lays its two cards side by side from `lg` (one column below), with the hints at 14px. Artboard: _Il mio account_.
- **The accounts table** gets the row-action pattern of SPEC-037 T4: "Modifica" stays a button; "Nuova password", "Disattiva"/"Riattiva" and "Elimina…" go into the shared `RowActionsMenu`, Elimina last and in `danger`. Artboard: _Account e giocatori_.
- **Sign-up**'s card is 400px with the logo centred above and the title on one line at that width — shortened in both catalogues if "Richiedi un account da DM" does not fit (§10.2); the secondary links sit under the button. Artboard: _Registrazione_.

### 5.6 The map's place list (T6)

With a world, the geography page shows a side panel beside the full-height map, from `lg`: the current level's places as a list (name, kind), filtered by a search box; choosing one centres the map on it and opens its popover, as clicking its marker does. The panel collapses to a button below `lg`. Places without a position are listed under a separate "Non posizionati" heading, linking to the existing pool (SPEC-017). Artboard: _Geografia_.

**Edge cases**

| Situation                                 | Expected behaviour                                                    |
| ----------------------------------------- | --------------------------------------------------------------------- |
| A record with no image in `LibraryRow`    | The domain's placeholder, same size; the row does not shift           |
| A search result with an empty description | Name and domain only, no blank line                                   |
| A player on the overview                  | No "Modificati di recente" (it can name records the player can't see) |
| Closing the "Imposta data" dialog unsaved | Nothing changes; the box keeps the old date                           |
| A level with 200+ places in the map panel | The list scrolls inside the panel; the filter narrows it              |
| Disabling or deleting the last active DM  | The server's refusal is shown, as today; the menu does not hide it    |

## 6. Data model changes

None. "Modificati di recente" reads existing `updatedAt` columns.

## 7. Metadata changes

None to the fields. `LibraryRow` needs to know which `PageMeta`s are a domain's subtitle and metadata; if `listConfig` cannot say so today, T3 adds that choice to the domain's list config, not to the row component.

## 8. Acceptance criteria

- [ ] No `text-xs` or sub-14px text class outside the vendored allow-list, and the new lint rule fails on one.
- [ ] No native `<select>` or `<input type="file">` is visible on a calendar, history, world-creation or map-upload page; each new or changed control has a story whose axe check passes.
- [ ] Every public compendium list's row view renders `LibraryRow`; a deity card has no coloured frame and shows the magic colour on the portrait border and a dot.
- [ ] A search result shows its domain icon and label and, when the record has a description, an excerpt of at most ~140 characters without markup.
- [ ] The campaign list has no form on the page until "Nuova campagna" is clicked; the campaign and world calendars show a read-only date box with "Imposta data".
- [ ] A DM's overview lists at most five recently updated records of the route system, none from campaign material; a player's shows none.
- [ ] The accounts table's row shows "Modifica" and a "⋯" menu with "Elimina…" in `danger`.
- [ ] Sign-up's title fits one line at 400px, shortened if needed (§10.2).
- [ ] Choosing a place in the map's side list centres it and opens its popover.
- [ ] `e2e/a11y.spec.ts` passes with zero violations; existing e2e specs stay green (updated where they found a form or button that moved into a dialog or menu).
- [ ] Coverage has not dropped.

## 9. Implementation plan

One PR per task, each merged before the next (AGENT_WORKFLOW). T1 goes first because every later task would otherwise carry `text-xs` it then has to fix; the rest can go in any order.

1. **T1 — 14px floor and its lint rule.** The 34 components, layout fixes where the size grows, `eslint/` rule + allow-list + its test.
2. **T2 — Styled selects and one drop zone.** `TodayPanel`, `WorldDateInput`, `DateSystemToggle`, the switchers if they qualify; a `FileDropZone` extracted from `ImageInput`, used by `CreateWorldForm` and `MapUploadControl`.
3. **T3 — `LibraryRow`, deity colour, search rows.** The libraries' row view, `DeityCard`, `CrossEntitySearchResults` and `SearchResultItem` gaining an optional excerpt (read, not searched).
4. **T4 — Campaign list dialog, "Imposta data" boxes, "Modificati di recente".** The campaign list page, both calendar pages, a new `fetchRecentlyUpdated` (one function per file) over the search domains.
5. **T5 — Account page, accounts row menu, sign-up.** `OwnAccountForms`, `AccountRowActions` on `RowActionsMenu`, `SignUpForm` / `AuthBrandPanel`.
6. **T6 — The map's place list.** A side panel in the geography page, reusing the place data the page already loads and the popover's open-on-select path.

**Risks**

- T1 touches the month grid and the stat blocks, the densest layouts: the stories of both are the check, and any cell that cannot fit 14px is reported rather than shrunk back.
- T4 moves forms into dialogs that e2e specs fill in directly (`calendar`, `campaign`, `several-campaigns` specs): they need an "open the dialog" step, as SPEC-037 T4's `rowActions.ts` helper did for row actions.
- T6 couples the panel to the map's selection state (`useSelectedMapLayer`, SPEC-035 T6): it must reuse it, not keep a second selection.

## 10. Open questions for the DM

1. ~~**The campaign "Note" tab.**~~ **Answered 2026-12-14: left out of this spec.** A campaign has no notes field; the idea is in `docs/ROADMAP.md` for a spec of its own.
2. ~~**Sign-up title.** If "Richiedi un account da DM" does not fit one line at 400px, may the catalogue shorten it (e.g. "Account da DM")?~~ **Answered 2026-12-15: no** (keep the wording, let it wrap). **Changed by the DM 2026-12-16: yes** — if "Richiedi un account da DM" does not fit one line at 400px, T5 shortens it in both catalogues.

## 11. Outcome

Shipped in six PRs, one per task:

- **T1 (2026-12-15) — the 14px floor.** 47 `text-xs` became `text-sm` across 30 files, in `app/ui/**` and the three vendored map pieces the app renders. §1's count missed three sub-14px sizes written as arbitrary values, fixed in the same pass: the uppercase table heads at `text-[13px]` (`EntityList`, `AccountsTable`, `AdventureLadder`, `BudgetPanel`), `MapPOIPanel`'s four action labels at `text-[10px]`, and the area editor's midpoint "+", a 10px glyph inside a 14px handle, which is now drawn as an SVG because no 14px text fits there. The rule is `eslint/textSizeFloor.mjs`, with `eslint/textSizeAllowList.mjs` holding the five vendored files only the unmounted `MapMain` draws. Both class rules are `no-restricted-syntax`, and a file keeps only one of those, so `eslint.config.mjs` applies them in three blocks whose files do not overlap; `eslint/textSizeFloor.test.ts` resolves the config for a file of each kind to prove that neither rule silently replaces the other. Every story of the touched components was checked at 1280px and 390px for clipped text and horizontal page scroll. Nothing needed a layout change, and no cell had to be shrunk back. Four phone-width overflows showed up and were compared against `main`: the month grids (651px both before and after, by design: `min-w-[640px]` in its own scroll box), `AccountsTable` (626 → 628px, the four row buttons T5 moves into a menu), and the scene rows (443 → 453px, filed as TD-168, since the creature and loot rows T1 did not touch overflow the same way).
- **T2 (2026-12-16) — the design system's own selects and one drop zone.** `TodayPanel`'s three selects, `WorldDateInput`'s three and `DateSystemToggle` are the styled `Select`, which gained four options for them: `keepOrder` (a month, an hour or a date system has an order that the control's alphabetical sort would scramble), `groups` (headed groups, the stand-in for `TodayPanel`'s environment `<optgroup>`s, drawn as `role="group"` inside the listbox), `ariaLabel` (a visually hidden label, not `aria-label`, because Headless UI then names the button from the label and its own text and axe's `label-content-name-mismatch` stays quiet) and `disabled`. A select's "no hour" is the value `-1`, since a listbox value cannot be `null`. `FileDropZone` (`app/ui/forms/inputs/`) is `ImageInput`'s old zone, extracted: `ImageInput`, `CreateWorldForm` and `MapUploadControl` draw it, the last two showing the chosen file's name until their own submit. Its file input is still there, visually hidden and named by the label, so the e2e setup that sets files on it did not change. Of the other native selects §5.2 listed, the header's three switchers and `SelectButtonery`'s long-group select stay native with the reason written beside them (`selectTone.ts`, `SelectButtonery.tsx`: already drawn in the design system's tokens; the switchers navigate on change and open the phone's own picker in the drawer), and `MapGridConfigPanel` keeps its recorded one. `LocationFilterControl` and `AttachEntityButton` had no reason to stay, only scope: neither is on a page §8 checks, and moving them means rewriting three map e2e specs, so they are TD-169. The e2e specs that picked a calendar select with `selectOption` go through `e2e/helpers/styledSelect.ts` now.
- **T3 (2026-12-16) — one compendium row, the deity's colour, search rows.** `LibraryRow` (`app/ui/components/`) is a Headless UI `Disclosure`: a 48px thumbnail (`RecordThumbnail`'s new `row` size) or a domain's own mark in that slot (`leading`), the name in Cinzel with a subtitle, the metadata right-aligned (hidden on a phone), and a chevron that opens the record's card. Controls of a row's own (the NPC's faction link and "assign a place") sit in `actions`, beside the button, with the chevron then a second button named "Mostra dettagli", as `NpcCard` already did. The six 5e cards (`SpellCard`, `MagicItemCard`, `NpcCard`, `DeityCard`, `FactionCard`, `TreasureCard`) draw it, their panels unchanged; a spell's level glyph is its placeholder, and an NPC's appearance, which no longer fits a row, opens the card. The eight Daggerheart lists with a row view (adversaries, ancestries, armour, communities, domain cards, environments, loot, weapons) draw it too, expanding to the same card the card view shows; classes and domains have no row view (each row is a link to its own page) and are unchanged. Subtitle and metadata are each card's choice of its own `PageMeta`s, passed as nodes: no `listConfig` change was needed (§7). The deity's magic colour left the 8px frame: it is the portrait's 3px border and a dot (the same `border-*` class on a round `span`, so `magicColors` gained no entry) beside the magic's name in the row's metadata; the rank/type/alignment line moved to the top of the card, and the tarot glyph that marked a Divinità's rank in the row went with it (the card still lists the tarot). Search results are rows with the domain's icon (`searchDomainIcons.ts`, the overview cards' icons for the world's six), the name as the link, the domain's label, and `searchExcerpt` of the description (plain text, ≤140 characters, cut at a word). Places have no excerpt: `searchPlacesByTitle` selects only `id` and `title`, and widening it was left out.
- **T4 (2026-12-16) — dialogs for the campaign and the dates, and "Modificati di recente".** The campaign list's inline form became `NewCampaignButton` (`app/ui/campaigns/`): "Nuova campagna" in the page header, or in the new empty state when there is no campaign, opens the same `CampaignForm` in a `Modal`. `CurrentDayForm` and `MoonReferenceForm` show the date as a read-only box with "Imposta data" (`calendar.setDateButton`), which opens the `WorldDateInput` in a dialog; "Annulla" or closing drops the draft, and "Avanza di un giorno" and "Rimuovi" stay on the page. `fetchRecentlyUpdated` (`app/lib/data/search/`) reads the five latest `updatedAt` rows of each search domain the route system has, merges them and keeps five; factions are absent because their table has no `updatedAt` and §3 adds no column. `RecentlyUpdated` (`app/ui/dashboard/`) draws them under the next-session card as search-style rows with the relative time, and renders nothing when the list is empty; the overview calls it for a DM only. The e2e specs that created a campaign or set a date go through `createCampaignInDialog` (`e2e/helpers/ensureCampaign.ts`) or open the dialog first.
- **T5 (2026-12-16) — accounts and sign-up.** "Il mio account" lays its two cards in two columns from `lg` (one below; the hints were already 14px after T1). The accounts table keeps "Modifica {name}" as a button and moves "Nuova password", "Disattiva"/"Riattiva" and "Elimina…" into a "⋯" menu named "Altre azioni per {name}", Elimina last in `danger`; the menu entries are short (`accounts.page.menu.*`) because the button already names the account. `RowActionsMenu` is domain-bound (page type, export, record delete), so its menu became `ActionsMenu` (`app/ui/components/`), a list of entries with a `danger` flag that both draw; `RowActionsMenu`'s look and entries did not change. The sign-up card was already 400px with the logo centred and the back link under the button; its title did not fit one line there (64px for a 48px line, measured by the new `TitleOnOneLine` story), so per §10.2 it is "Account da DM" / "DM account" in the catalogues. The accounts e2e spec picks the menu entries through `chooseRowAction`.
- **T6 (2026-12-16) — the map's place list.** `MapPlaceList` (`app/ui/geography/`) sits beside the map from `lg` and opens over it from a "Luoghi (n)" button below (the temporary-markers button moved down a row there to make room). It lists the map in view's places and landmarks together, sorted by name, each with its kind ("Area", "Luogo", or a landmark's category), filtered by a search box with the context menu's case-insensitive match; a long list scrolls inside the panel. `WorldMap` builds the list from the data it already holds (`useNavigableChildren`, `usePOIManager`) and, on a choice, pans to the place keeping the zoom and calls the same popover handlers a marker click does, so `useSelectedMapLayer` marks it and the list marks the open one with `aria-current`. A landmark needs its row id for the popover; `usePOIManager` gained `openPOI`, which looks it up the way its marker click does. Deviation from §5.6: the pool has no page to link to (SPEC-017 placed it in the map's context menu), so the "Non posizionati" section lists the places that belong on this map with a hint to position them from the right-click menu; a player sees no such section. Two POI-panel e2e specs located a row as "the last `div` holding a button with this title", which the list now matches too; they exclude the list.
- **Follow-up (2026-12-16) — the header's switchers, by the DM's choice.** After T2 kept them native, the DM chose a styled control on a desktop and the native one only on a phone. `HeaderSelect` (`app/ui/dashboard/`) draws either, in `selectTone.ts`'s two tones: `SystemSwitcher`, `LocaleSwitcher` and `CampaignSelector` take a `native` flag, and `DashboardHeader` passes it for the phone drawer only, so the band and the account menu show a Headless UI listbox (no portal, so the account menu's outside-click does not close it). The e2e specs that chose a system or a campaign with `selectOption` open the listbox instead.
