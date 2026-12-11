# SPEC-037: Top-header navigation and the page structure from the design critique

- **Status:** Shipped 2026-12-11 (T1–T5). Agreed 2026-12-11
- **Date:** 2026-12-11
- **Phase:** 5 (`docs/ROADMAP.md`, "A design system" — the follow-up to SPEC-035)
- **Related:** [SPEC-035](./035-design-system.md), [ADR-0022](../adr/0022-semantic-colour-tokens-in-theme.md), [ADR-0013](../adr/0013-game-systems.md), [SPEC-022](./022-accounts-roles-and-party-visibility.md) (players' pages), TD-114, TD-117

---

## 1. Problem

SPEC-035 gave every page the "Pergamena e inchiostro" look, but a design critique of all 70 routes, run on 2026-12-11 against the app with seed data, found that the problems left are structural, not stylistic. The critique is a Claude Doc, [Hellshgaz — critica del design di tutte le pagine](https://claude.ai/artifact/7dxHypD8NYvNQLfW27UGHt), and the mockups of every page template are a design canvas, [Hellshgaz — mockup del redesign](https://claude.ai/artifact/5GxdmQnFeDSJS5qPrBBy1W). The four critical findings, from a DM's seat:

- **The sidebar hides its own controls.** It is a flat list of 13 tiles (5e) or 17 (Daggerheart), each 48px tall, so on a 900px-high screen the system switch, the language and "Esci" sit below the fold and are never seen.
- **On a phone, most of the app cannot be reached.** The sidebar collapses into one horizontal row: three icons fit, then two truncated selects and the sign-out tile. The other ten or more sections have no way in.
- **List filters are hard to read.** Two or three rows of filled red buttons (spells: 8 classes and 11 levels), and the active one is only a slightly darker red.
- **Form buttons look inverted.** "Crea" is pale and reads as disabled; "Annulla" is outlined in red and reads as the primary action.

The moderate ones: a pencil beside almost every tile, an unlabelled second link repeated 10–14 times; empty lists that show nothing but a search box and disabled pagination; detail pages with no hierarchy between metadata and text; a dashboard of bare counts.

## 2. Goal

Every dashboard page is reached from a two-row header that never hides a control, on a phone as on a desktop, and the list, form and empty-state templates make the primary action and the active state obvious.

## 3. Non-goals

- **No new colours or fonts.** Every change uses SPEC-035's tokens and primitives. A token is added only if a task cannot be drawn without one, and is flagged to the DM.
- **No change to routes, permissions or the metadata layer.** The same pages exist at the same URLs; a player is offered exactly the pages `PLAYER_PAGES` opens to them; field order, columns and filters still come from `pagesConfig.ts`.
- **No new features hidden in the redesign.** The dashboard's "next session" card (T5) shows data the app already has; it does not add session tracking.
- **No search-as-you-type in the header.** The header's search box submits to the existing `/search` page.
- **No Consulta/Modifica switch in the navigation.** The DM rejected it on 2026-12-11 (see §5.2).

## 4. User stories

- As a DM, I want the system switch, my account and the search always in view, so that I never scroll the navigation to find them.
- As a DM on a phone, I want to reach every section from a menu, so that I can look something up at the table.
- As a DM, I want to see at a glance which filter is on, so that I trust the list I am reading.
- As a DM, I want the primary button of a form to look like one, so that I do not hesitate before saving.
- As a DM, I want an empty section to tell me what it holds and how to add the first record.

## 5. Behaviour

The reference is the design canvas linked in §1. Its `Header` component is the source for §5.1; every desktop artboard uses it.

### 5.1 The header (T1)

Two rows, full width, replacing the sidebar on every page under `/dashboard/[system]`.

**Top row**, on the ink-red band (`bg-accent`, `text-on-accent`): the logo and "Campaign Settings" (links home); the **sections**; a **search box** ("Cerca nel mondo…", submits `?query=` to `/search`, `/` focuses it); the **system switch** (a DM) or the **campaign selector** (a player with two campaigns or more, SPEC-022 §9); the **account menu**.

**Second row**, on `surface-sunken`: the items of the current section, the current one underlined in accent with a heavier weight (colour is not the only signal). The page content takes the full width under it, 264px more than beside the sidebar.

**Sections and their items**, decided with the DM on 2026-12-11:

| Section            | Items                                                                                                                  | Shown            |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------- | ---------------- |
| Campagna           | Panoramica (home), Campagne e avventure                                                                                | always           |
| Mondo              | Geografia, Storia, Calendario del mondo, Religione, Fazioni, Personaggi                                                | always           |
| Compendio          | 5e: Incantesimi, Oggetti magici, Tesori. Daggerheart: Classi, Sottoclassi, Domini, Carte dominio, Ascendenze, Comunità | always           |
| Incontri e bottino | Avversari, Ambienti, Armi, Armature, Bottino                                                                           | Daggerheart only |
| Gestione           | Account e giocatori                                                                                                    | a DM only        |

A catalogue item is shown only under its system (ADR-0013 rule 4), as today. A player sees only the items whose page is in `PLAYER_PAGES`, and a section with no item left is not shown. **The current section** is the one holding an item whose page or admin page the URL is in (`/admin/npc/new` is under Mondo → Personaggi); on a page no item names (search, credits, the own account, a campaign's or adventure's page) it is the section that page belongs to, or none.

**The account menu** (a button with the user icon, `aria-haspopup="menu"`) holds: Il mio account, Lingua (the locale switch), Crediti, Esci. Language and sign-out leave the navigation for it.

**The campaign calendar** stays reached from its campaign's page: it is one calendar per campaign, so a single nav item would have to guess which.

### 5.2 "Modifica" in the page header (T1)

The pencils go. A public list page's header carries a **Modifica** button, a DM's only, that opens that section's admin list; the admin list's header carries **Fine modifica**, back to the public list. Both are derived from the header's own section table, so a page needs no new prop. Decided by the DM on 2026-12-11, in place of the critique's first proposal, a Consulta/Modifica switch in the navigation.

### 5.3 Mobile (T1)

Below `md` the top row becomes a bar: a menu button, the logo and a search link. The menu opens a drawer (a modal `<dialog>`, so focus is trapped and Esc closes it) with the system switch or campaign selector, every section as a heading with its items under it, and at the bottom the account, language and "Esci". Navigating closes it. Every target is at least 44px.

### 5.4 The list toolbar (T2)

One toolbar row above every public and admin list: search, the filters as outline chips with the active chip filled ink (`bg-ink text-surface-raised`), long groups (a spell's level, an item's type) as a select, then the result count and "Azzera filtri" as a link. The filled-red filter buttons go.

### 5.5 Forms (T3)

The creation and edit forms become one column of titled sections (at most 720px wide), labels 14px, rich-text editors full width, and a sticky action bar at the bottom: the primary action filled accent on the right, "Annulla" as a ghost button.

### 5.6 Consistency (T4)

An empty list shows a titled empty state with one line on what the section holds and "Crea il primo…" (a DM only); pagination is hidden with one page. One `PageHeader` (Cinzel title, ornament, optional subtitle, actions on the right) replaces the variants. An admin table's row actions go into a "⋯" menu, with Elimina in `danger`.

### 5.7 Bespoke pages (T5)

The overview oriented to the next session (the active campaign is the most recently updated one, the DM's answer of 2026-12-11), the campaign page with tabs, the calendar's month grid as its default view, the Daggerheart detail pages with a side data card, and the map at full height. Each is drawn in the canvas.

**Edge cases**

| Situation                                 | Expected behaviour                                                        |
| ----------------------------------------- | ------------------------------------------------------------------------- |
| A player in no campaign                   | Sections with the rules catalogues and credits only; no campaign selector |
| A page under no section (search, account) | No section is highlighted; the second row shows nothing                   |
| Narrow desktop (768–1280px)               | The top row wraps; section labels stay 14px                               |
| A 5e catalogue URL under Daggerheart      | Still a 404 (ADR-0013); the header never links to one                     |

## 6. Data model changes

None.

## 7. Metadata changes

None.

## 8. Acceptance criteria

- [ ] No dashboard page renders the sidebar; every one renders the header, with the system switch (or campaign selector) and the account menu in the first 120px.
- [ ] Every page the old sidebar linked to is linked from the header, for a DM under each system, and for a player exactly the `PLAYER_PAGES` ones.
- [ ] At 390px every section's items are reachable through the drawer.
- [ ] A public list shows "Modifica" to a DM and not to a player; the admin list shows "Fine modifica".
- [ ] `e2e/a11y.spec.ts` passes with zero violations; each new component has a story whose axe check passes.
- [ ] T2–T5 each meet their section's description and keep the same tests green.
- [ ] Coverage has not dropped.

## 9. Implementation plan

One PR per task, each merged before the next (AGENT_WORKFLOW).

1. **T1 — Header, mobile drawer and "Modifica".** A pure section table (`app/ui/dashboard/navSections.ts`) with the filter by system and role and the current-item lookup, unit-tested; `DashboardHeader` (server) composing `SectionNav`, `HeaderSearch`, `AccountMenu` and `MobileNav` (client); `ManageLink` in `ListPage` and `AdminListHeader`; the layout switches to a column. `sidenav.tsx`, `nav-links.tsx` and their tests and stories go; the switches get a variant for the red band.

   **Done 2026-12-11.** As described, with two findings. Leaving a closed headlessui `Dialog` mounted for the drawer stopped the map's own dialogs from making the page behind them inert (`e2e/player-map.spec.ts` found three "Chiudi" buttons), so the drawer is mounted only while open. And the header leaves the map wider and ~105px shorter at 1280×720, which centres the e2e world's 500px image further right: four map specs that right-clicked fixed points beside the old sidebar now click inside the image.

2. **T2 — List toolbar and chip filters.** `ListPage`, `AdminListHeader`, `SelectButtonery`, `ResetSearchButton`.

   **Done 2026-12-11.** "Long" is a rule, not a list: a field with more than eight options (`MAX_CHIP_OPTIONS`) is a select, so a spell's level (10), a magic item's type (9) and a domain card's level (10) are selects and every other group is chips. The canvas's spell list drew the opposite (classes as a select, levels as chips); this follows §5.4's text instead. The groups sit in one raised `FilterBar` panel under the toolbar, "Azzera filtri" is a link beside the count, and the Daggerheart rows/cards switch became a segmented ink toggle. `SelectButtonery`'s unused count, size and option-subset props were removed, with `FilterOptionStats`.

3. **T3 — Sectioned forms with a sticky action bar.** `EntityForm`, `PageForm`, `BaseButton`'s secondary/ghost variants, the domain forms' layouts.

   **Done 2026-12-11.** A generic `FormSection` (title, optional line, one or two columns) frames every `EntityForm` layout — seventeen domain forms, with eleven shared section titles in `common.form.sections` — and the per-domain percentage grids are gone; which field goes in which section stays in the domain form (TD-09). `EntityForm` is capped at 720px with a sticky bar ("Modifiche non salvate" on the left once edited, "Annulla" as the new `ghost` variant, then the action). `PageForm` keeps its inline bar but follows the same order and drops its fixed widths. Labels were already 14px; they are now semibold. Inputs keep their height.

4. **T4 — Empty states, one `PageHeader`, row-action menu.**

   **Done 2026-12-11.** A shared `EmptyState` (title, one line, an optional action) replaces the lists' bare "Nessun … trovato": each domain has its own `emptyTitle`/`emptyDescription`/`createFirst` under its `page` messages (`listConfig.pageMessagesKey`), and "Crea il primo…" appears only on the admin lists, which are a DM's. When only a filter empties a list, the table or library stays (its filters live there) and a "Nessun risultato" state with "Azzera filtri" follows; `Pagination` renders nothing with one page. `PageTitle` was renamed `PageHeader` and gained a `subtitle`; the overview, the Daggerheart class page and the campaign/adventure headers (whose "Modifica" moved into `actions`) dropped their own `h1`s. The auth pages and the Daggerheart domain's coloured band keep theirs: the first are not dashboard pages, the second is T5's. An admin row shows "Modifica" and a "⋯" headlessui `Menu` ("Posiziona sulla mappa" for NPCs and deities, "Esporta in Markdown", then "Elimina…" in `danger`); `DeleteButton` became the controlled `DeleteRecordDialog`, and the e2e specs reach row actions through `e2e/helpers/rowActions.ts`. `AssignLocationButton`'s `"button"` variant is now unwired (the cards use `"text"`); it stays, per the "unused is not dead" rule.

5. **T5 — Bespoke pages:** overview, campaign, calendar, Daggerheart details, map.

   **Done 2026-12-11.** The DM's overview leads with a "Prossima sessione" card (`fetchNextSession`): the system's most recently updated active campaign, its first active adventure (else first planned) with its scene count, the campaign's "today", party size and linked accounts, and "Apri l'avventura" / "Calendario". A player's overview keeps only the counts, now compact cards under an "Il tuo mondo" `h2` (their titles became `h3`). The campaign page has a breadcrumb and link tabs (`TabNav`, `?tab=`): Avventure (default), Calendario (the calendar link and the upcoming events) and Giocatori; the current-day widget and a players summary sit in a side column beside every tab. The canvas's "Note" tab was left out: a campaign has no notes field, and adding one is a feature. Both calendars (the campaign's and world history) open on the month grid; `?view=list` asks for the list. The Daggerheart class page moved its numbers, domains, origin and items into a side `DataCard` with an `OnThisPage` nav (`DetailLayout`, shared); the domain header became a raised card edged in the domain's colour with the `PageHeader` title and ornament. The map asks the dashboard layout for a thin margin (`data-full-height`, a `has-[]` variant on the content pane) and is framed. Left for later, as not in §5.7's text: the canvas's "Modificati di recente" list on the overview (a cross-domain read), the map's side list of places, and a more compact campaign calendar header (its current-day form still sits above the grid).

**Risks**

- E2E specs that find links through the sidebar's landmark name (`game-systems.spec.ts`) move to the header's.
- PR #459 (the campaign's "today" widget) touches the campaign page; T5's campaign page waits for it.

## 10. Open questions for the DM

1. ~~Header or sectioned sidebar?~~ **Answered 2026-12-11: the two-row header.**
2. ~~A Consulta/Modifica switch?~~ **Answered 2026-12-11: no; "Modifica" in each section's page header.**
3. ~~Which campaign is the overview's?~~ **Answered 2026-12-11: the most recently updated.**

## 11. Outcome

Shipped 2026-12-11 in five PRs (#461–#464 and T5's). Every dashboard page is under the two-row header with the drawer on a phone; lists have the chip toolbar, forms the sectioned layout with a sticky bar, empty lists an empty state, and the overview, campaign, calendars, Daggerheart class/domain pages and map their bespoke layouts. What T5 left for later is listed in its entry above.
