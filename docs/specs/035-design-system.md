# SPEC-035: A design system — "Pergamena e inchiostro"

- **Status:** Shipped 2026-12-09 (T1–T8, §9). Agreed 2026-12-08
- **Date:** 2026-12-08
- **Phase:** 5 (`docs/ROADMAP.md`, "A design system")
- **Related:** [ADR-0022](../adr/0022-semantic-colour-tokens-in-theme.md), [ADR-0021](../adr/0021-storybook-for-ui-components.md), [ADR-0006](../adr/0006-bilingual-ui.md), TD-112, TD-115, TD-118, CLAUDE.md rule 8

---

## 1. Problem

The app works, but it has no look of its own. A DM opening it sees a generic admin dashboard: grey tables, blue links, a font pairing (Inter + Lusitana) left over from the Next.js tutorial. Nothing about it says "fantasy world", and nothing makes one page feel like it belongs to the same book as the next.

Underneath, the styling has no shared vocabulary. Checked 2026-12-08: 868 raw Tailwind palette classes (`bg-gray-100`, `text-blue-600`, …), 154 of them distinct, across `gray`, `zinc`, `slate`, `stone` and a dozen accent families. Changing "the colour of a secondary surface" means finding every place someone happened to pick a grey. Storybook (ADR-0021) catalogues the components, but nothing in it says which ones are the sanctioned building blocks or what their variants are for.

## 2. Goal

Every page of the app reads as one illuminated tome — parchment, ink and rubric red — built from a small set of semantic tokens and sanctioned primitives that Storybook documents, so that a new page is styled by choosing tokens, not colours.

## 3. Non-goals

- **No dark mode.** The direction is a light parchment theme. TD-115 already removed the stray `dark:` classes; this spec does not start a dark theme. The tokens make one possible later; that would be its own spec.
- **No per-system recolouring.** 5e, PF2 and Daggerheart share one palette. The active system is shown by the sidebar switch and page labels, not by changing the accent colour. _(Decided by the DM, 2026-12-08: one accent for every system.)_
- **No illustration pipeline.** Portraits and record images stay what ADR-0017 makes them; empty states get an ornament, not commissioned art.
- **No change to layout logic or the metadata layer.** Field order, list columns and filters stay where `pagesConfig.ts` puts them. This is a visual pass.
- **No rulebook prose in mock-ups, stories or fixtures** (`docs/domain/licensing.md` §6).
- **No new component library** (shadcn, Radix themes, MUI). The primitives are the ones already in `app/ui/`.

## 4. User stories

- As a DM, I want the app to feel like my campaign's book, so that preparing a session is pleasant rather than clerical.
- As a DM, I want every page to look like the others, so that I stop noticing the interface and see my world.
- As the maintainer (or an agent), I want to style a new component by picking a semantic token, so that I cannot drift from the palette by accident.
- As the maintainer, I want Storybook to show which components are the primitives and when to use each variant, so that I do not invent a sixth button style.

## 5. Behaviour

The reference is the agreed design canvas, [Hellshgaz — direzioni visive fantasy](https://claude.ai/artifact/8aKbt6m4PrjDncdRpdqGqa), direction **A · Pergamena e inchiostro**. It has three screens in that direction: the spell list with an NPC card, the NPC page, and the world map. The DM chose it on 2026-12-08 over B (dark grimoire) and C (cartographer's atlas).

### 5.1 Colour tokens

Declared once, as Tailwind v4 `@theme` variables in `app/ui/global.css` (ADR-0022), so each becomes a utility (`bg-surface`, `text-ink-muted`, `border-rule-strong`, …).

| Token                    | Value     | Use                                                       |
| ------------------------ | --------- | --------------------------------------------------------- |
| `--color-surface`        | `#F4ECD8` | Page ground (parchment)                                   |
| `--color-surface-raised` | `#FBF6E9` | Cards, tables, inputs, modals                             |
| `--color-surface-sunken` | `#E9DDC0` | Sidebar, wells                                            |
| `--color-surface-alt`    | `#F1E7CF` | Zebra rows, image placeholders, DM-only callouts          |
| `--color-ink`            | `#2B2118` | Body text, headings                                       |
| `--color-ink-muted`      | `#5E4E3A` | Labels, secondary text, `<dt>`                            |
| `--color-accent`         | `#7A1F1F` | Rubric red: primary action, links, table header rule      |
| `--color-accent-strong`  | `#5C1515` | Hover and pressed state of `accent` (added in T1)         |
| `--color-on-accent`      | `#FBF6E9` | Text on an accent fill                                    |
| `--color-ornament`       | `#7A5C14` | Gilt: eyebrow labels, level pills, ornaments, tags        |
| `--color-rule`           | `#CDBB94` | Decorative borders and dividers only (not controls)       |
| `--color-rule-strong`    | `#8C7A5B` | Borders that identify a control (inputs, outline buttons) |
| `--color-danger`         | `#A8321C` | Destructive actions, error text                           |
| `--color-danger-strong`  | `#7F2414` | Hover and pressed state of `danger` (added in T1)         |
| `--color-success`        | `#2F5D4A` | Success toasts and states                                 |
| `--color-focus`          | `#1F4E79` | Focus ring                                                |
| `--color-fear`           | `#4A2A6A` | Daggerheart's Fear marker (added in T4)                   |
| `--color-milestone`      | `#1D5C63` | Daggerheart's scene milestone (added in T5)               |
| `--color-landmark-*`     | 14 hues   | A landmark's category on the map (added in T6, see below) |
| `--color-event-campaign` | `#33407A` | A campaign's own event on a calendar (added in T7)        |
| `--color-event-history`  | `#6E4A1F` | A world-history event on a calendar (added in T7)         |

**Contrast, measured 2026-12-08** (WCAG 2.x relative luminance), against `surface` / `surface-raised` / `surface-sunken`:

| Foreground                 | Ratios             | Requirement  |
| -------------------------- | ------------------ | ------------ |
| `ink`                      | 13.4 / 14.6 / 11.7 | 4.5:1 text   |
| `ink-muted`                | 6.8 / 7.4 / 5.9    | 4.5:1 text   |
| `accent`                   | 8.7 / 9.5 / 7.6    | 4.5:1 text   |
| `ornament`                 | 5.3 / 5.8 / 4.6    | 4.5:1 text   |
| `danger`                   | 5.7 / 6.2 / 5.0    | 4.5:1 text   |
| `success`                  | 6.4 / 7.0 / 5.6    | 4.5:1 text   |
| `rule-strong`              | 3.5 / 3.9 / 3.1    | 3:1 non-text |
| `on-accent` on `accent`    | 9.5                | 4.5:1 text   |
| `fear`                     | 9.7 / 10.6 / 8.5   | 4.5:1 text   |
| `surface-raised` on `fear` | 10.6               | 4.5:1 text   |
| `milestone`                | 6.5 / 7.0 / 5.6    | 4.5:1 text   |
| `landmark-*` (lowest)      | 4.7 / 5.1 / 4.1    | 3:1 non-text |
| `event-campaign`           | 8.3 / 9.0 / 7.2    | 4.5:1 text   |
| `event-history`            | 6.7 / 7.3 / 5.9    | 4.5:1 text   |

`rule` (1.75:1 on `surface-raised`) is below the 3:1 non-text floor on purpose: it is decoration. **A control's boundary must use `rule-strong`.** The canvas drew inputs with `rule`; the implementation corrects that.

`accent` and `danger` are both reds. They are told apart by lightness and by form, not by hue alone: a destructive button is never the filled primary style, and it always carries its icon and a verb ("Elimina").

### 5.2 Typography

- **Display (headings, buttons, table headers):** Cinzel, 500/700.
- **Text:** EB Garamond, 400/600 and italic 400.
- Both through `next/font/google` in `app/ui/fonts.ts`, replacing Inter and Lusitana, exposed as `--font-display` and `--font-text` in `@theme`.
- Body size 17px (Garamond runs small); line height 1.45.
- Table headers and eyebrow labels: Cinzel 12–13px, uppercase, `tracking-[.08em]`–`[.12em]`.
- Italic Garamond for epigraphs: a record's one-line summary, a place's description in a panel.

### 5.3 Ornament and shape

- Radius 6px on controls, 8px on cards. No pills except level and tag chips.
- **One ornament:** a thin gilt rule with a central lozenge, under page and card titles. It is an `aria-hidden` inline SVG component, `Ornament`, not an image file.
- Cards may carry a double frame (`ring` of `surface` then `rule`), for featured cards only (the NPC card, the map's place panel). Lists stay flat.
- No gradients, no textures as images, no drop shadows beyond the double frame. Parchment is a flat colour.

### 5.4 Sanctioned primitives

These are the building blocks, each with a Storybook page that says what each variant is for:

| Primitive                                                | Today          | Change                                                                                                                                                   |
| -------------------------------------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BaseButton`                                             | 5 variants     | Restyled on tokens; `primary` filled accent, `secondary` outline accent, `neutral` outline ink, `danger` outline danger, `ghostDanger` unchanged in role |
| `PageTitle`, `SectionTitle`                              | exist          | Cinzel, with `Ornament` under `PageTitle`                                                                                                                |
| `Ornament`                                               | new            | The gilt rule                                                                                                                                            |
| `Card`                                                   | new, extracted | Surface-raised panel; `featured` adds the double frame                                                                                                   |
| `Tag`                                                    | new, extracted | Gilt outline chip (faction, place, level)                                                                                                                |
| `ListPage`, `EntityList`, `Pagination`, `SortableHeader` | exist          | Table on tokens: Cinzel header, accent rule, zebra rows                                                                                                  |
| `Modal`, `Toaster`, `Spinner`, skeletons                 | exist          | Restyled on tokens                                                                                                                                       |
| Form inputs (`app/ui/forms/inputs/`)                     | exist          | `rule-strong` border, `surface-raised` fill, focus ring                                                                                                  |
| `SideNav`                                                | exists         | Sunken parchment, system switch as buttons, active item raised                                                                                           |

A primitive is "new" only where the canvas shows a repeated pattern that three or more domain components would otherwise hand-roll. `Card` and `Tag` meet that test today; nothing else is added.

### 5.5 Stopping drift

A ratchet, per AGENT_WORKFLOW's "Ratchet, do not flip":

1. An ESLint rule (in `eslint.config.mjs`) rejects raw palette classes — `(bg|text|border|ring|…)-(gray|zinc|slate|stone|blue|…)-NNN` — in string literals.
2. It ships with an **allow-list of files not yet migrated**, generated from today's offenders. Each rollout PR (§9) removes its files from the list. The list only shrinks.
3. When the list is empty, the allow-list goes and the rule is simply on.

### 5.6 The map

`app/modules/maps/**` builds marker and popup HTML as strings (CLAUDE.md rule 8). Those strings use the same token utilities (`bg-accent`, `text-ink`), which Tailwind's scanner already picks up. Markers become accent dots with a `surface-raised` halo; the selected one gets a second ring. Leaflet's own controls are restyled in `global.css` under `@layer components`, the one place outside markup where styling is allowed, since Leaflet renders them.

### 5.7 Edge cases

| Situation                               | Expected behaviour                                                                                    |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Uploaded map image is dark or colourful | The frame around it is parchment; the image itself is never tinted.                                   |
| Long names (Cinzel runs wide)           | Titles wrap; table cells wrap; no truncation of a record's name.                                      |
| Italian strings longer than English     | Buttons size to content; no fixed-width buttons.                                                      |
| Player (read-only) view                 | Same look; DM-only callouts (`surface-alt` box, "Solo DM" label) never render for a player, as today. |
| axe finds a contrast failure in a story | It fails `pnpm test:storybook`, as ADR-0021 already makes it.                                         |

## 6. Data model changes

None.

## 7. Metadata changes

None. No `PageMeta` changes; the metadata layer does not hold styling.

## 8. Acceptance criteria

- [ ] `app/ui/global.css` declares every token in §5.1 in `@theme`, and nothing else in `app/` declares a colour value.
- [ ] `app/ui/fonts.ts` exports Cinzel and EB Garamond; Inter and Lusitana are gone.
- [ ] Storybook has a "Foundations" section: colours (with their contrast), type scale, ornament.
- [ ] Every primitive in §5.4 has a story per variant, with a one-line "use when".
- [ ] The raw-palette ESLint rule is on, with an allow-list, and `pnpm lint` passes.
- [ ] Each rollout PR removes its files from the allow-list; at the end the list is empty.
- [ ] `pnpm test:storybook` and `e2e/a11y.spec.ts` pass with zero `color-contrast` violations, with no story opting down to `"todo"` for a reason this spec introduced.
- [ ] Coverage has not dropped.

## 9. Implementation plan

_Fill in after the sections above are agreed._ Proposed slicing, one PR each, merged before the next (AGENT_WORKFLOW "One PR per task"):

1. **Foundations.** Tokens in `@theme`, fonts, `Ornament`, `Card`, `Tag`, the lint rule with its allow-list, Storybook "Foundations". Restyle `BaseButton`, `PageTitle`/`SectionTitle`, form inputs, `Modal`, `Toaster`, `SideNav`.

   **Found while building it (2026-12-08): the page ground cannot flip in T1.** Setting `body` to `surface` made 104 of 629 story tests fail axe's `color-contrast`, all on raw palette text that passes on white and not on parchment (`text-gray-500` measures 4.2:1 on `surface`; `text-blue-600` and `text-red-600` likewise). Fixing them is the rollout itself, so T1 ships the tokens, primitives and sidebar on the white ground, and **the last rollout PR sets `body` to `surface`/`ink`** once the allow-list is empty, at which point every page's text is already on tokens. Primitives that bring their own surface (`Modal`, inputs, the toast, the sidebar) are parchment from T1; five raw greys and reds that sat on those surfaces were moved to tokens in T1 for the same reason.

2. **Lists.** `ListPage`, `EntityList`, `EntityLibrary`, `Pagination`, `SortableHeader`, `AdminListHeader`: every list page changes at once.

   **Done 2026-12-08.** The table is a flat raised panel with a Cinzel header over a 2px accent rule and `surface-alt` zebra rows; a header's filter select resets to the text face, since it is a control. The pieces a list page is made of moved with it: `search.tsx`, `LocationFilterControl`, `RecordThumbnail`'s placeholder and `skeletons.tsx`. `EntityLibrary`, `ListPage`, `AdminListHeader` and `SortableHeader` held no raw palette class; the two headers' item count is now `ink-muted`.

3. **5e records:** spells, magic items, NPCs, deities, factions, treasures.

   **Done 2026-12-08.** The six record cards leave the dark slate panel for `Card` (raised parchment, rule border), with a new `compact` padding for cards that repeat down a library. Names are Cinzel, secondary lines `ink-muted`, an NPC's appearance is the italic epigraph, links are `accent`, a spell's level is a gilt numeral and the description's drop cap is rubric red. `ItemMeta` flips: its label is now the muted half, its value plain ink. `PlaceMapLink` moved here rather than with the map (T6), since it only sits on the NPC and deity cards. `DeityCard` keeps its magic-colour frame: that colour is campaign content, so `magicColors.ts` stays on the allow-list, and the card takes `Card`'s surface without `Card` itself, whose border class would fight the frame's.

4. **Daggerheart records:** the `app/ui/dh*` folders.

   **Done 2026-12-09.** The domain card, the ancestry and community cards (`HeritageCardView`) and the adversary and environment stat blocks (`StatBlockView`) sit on `surface-raised` with ink text; the heritage and stat-block bands, once slate and stone, are an ink band with parchment text and a Cinzel name, framed by a 2px ink rule. A domain's band and frame keep their colour: that is campaign content, so `dhDomainColours.ts` stays on the allow-list, and so does `DhDomainCardView.test.tsx`, which asserts those classes. The eight libraries' row lists are a ruled raised panel with Cinzel names; the class library and a class page's subclasses use `Card compact`. A stat block's number labels are Cinzel eyebrows in `ink-muted`, an adversary's Fear marker is a chip in a new `fear` token, a deep violet the DM asked for (2026-12-09) so it is not mistaken for the rubric accent, and links are `accent`. `app/ui/daggerheart/` moved with the `dh*` folders, since only they use it.

5. **Campaigns and encounters.**

   **Done 2026-12-09.** `app/ui/campaigns/` and the campaign page and its calendar page. A campaign in the list, a scene, the adventure ladder's and the budget's panels, the players and archived lists sit on `surface-raised` with a `rule` border; a creature's or a loot row inside a scene keeps a bare `rule` border, and the inline add form's well is `surface-alt`. The ladder and budget tables take the list pages' header (Cinzel, `ink-muted`, 2px accent rule), the ladder its zebra rows. Names and headings are Cinzel, secondary text `ink-muted`, links `accent`; an encounter or a battle-point total over budget is `danger`. The amber notes (a creature counted differently or left out, the lower-tier suggestion) and a scene's kind chip are gilt `ornament`; the archived banner is a `surface-alt` box with an `ornament` border. A Daggerheart scene's milestone, purple before, has a token of its own, `milestone`, a deep verdigris the DM asked for (2026-12-09): it is game vocabulary, like Fear, and kept apart from the gilt of levels and tags and from Fear's violet.

6. **Map:** `app/modules/maps/**` and `app/ui/geography/`.

   **Done 2026-12-09.** A place with a map of its own is an accent dot on a parchment halo; one without is the same dot hollow and dashed (SPEC-007 T1's distinction, which the emoji used to carry). A region's outline and wash, the drawing and outline-editing shapes, the measuring track and the grid lines take their colour from token classes (`stroke-accent`, `fill-accent`, `stroke-ink`) passed as Leaflet's `className`, which beat the SVG attributes Leaflet writes, so no hex colour is left in the live map code. Leaflet's container, tooltips, popups, bars and attribution are restyled in `global.css` under `@layer components` (§5.6); a place's tooltip is a Cinzel label on raised parchment. The place popover is a featured `Card`-style panel (double frame, no drop shadow) with a Cinzel title over the `Ornament`, an italic description and a filled accent "Apri mappa"; the floating map controls, the right-click menu, the landmark panel, the measuring and outline bars trade their drop shadows for a `rule` border. The landmark panel's header image sits under a flat ink veil rather than a gradient. The vendored, unwired components in `app/modules/maps/components/map/` (`MapDetailsPanel`, `MapSearchBar`, `MapTopBar`, `MapTileSwitcher`, `MapThemeSwitcher`, `MapUser`) were migrated too, so the allow-list can empty; their `dark:` variants were dropped, since the app is light-only (TD-115). Two of the DM's answers (2026-12-09) are built here too. **A landmark's category has a token family of its own**, `landmark-<category>` (`landmark-food-drink`, `landmark-religion`, …): fourteen map-ink hues, from burnt orange to charcoal, each at least 4.1:1 on the three grounds and on its own 15% tint, so the pin, the list icon and its tint all come from tokens and `poi-categories.ts` leaves the allow-list; they are kept off the accent, since a landmark is not an action. **The selected place** is the one whose popover is open: its marker gets a second ring (a parchment halo, then an accent outline), a landmark's pin an accent outline, and an area a heavier outline and deeper wash. Leaflet owns those elements, so the state is a class, not a prop: each layer is tagged with a key when drawn (`selectedLayer.ts`), and `useSelectedMapLayer` puts `is-selected` on the matching one, re-applying it when a refetch redraws the markers while the popover is open.

7. **Calendars, world pages and dashboard.** Added 2026-12-09 at the DM's request, since no slice named them: the calendar components (`app/ui/calendar/`), the world and world-calendar pages, the dashboard cards (`app/ui/dashboard/cards.tsx`), the credits, error and not-found pages, and the shared pieces still on the allow-list outside the map and accounts (`FormErrorSummary`, `BespokeFormErrorSummary`, `PageForm`, `ImageInput`, the rich-text input and toolbar, `RecordLinkPicker`, `RecordLinkTargetsProvider`, `AssignLocationModal`, `Spinner`, `CrossEntitySearchResults`).

   **Done 2026-12-09.** A calendar event's kind has a token pair of its own, `event-campaign` (indigo ink, `#33407A`) and `event-history` (umber, `#6E4A1F`, always with a dashed border), each at least 5.8:1 on the three grounds and 4.7:1 on its own 15% tint: in a month grid a campaign's event is a chip on its 15% tint, a world-history event the same chip dashed, and a history event in a campaign's list a dashed panel on a 10% tint. Before this the same world-history event was amber on a campaign's calendar and sky blue on the world's; it is now one colour on both. They are kept off the accent (an event is not an action) and off `focus`'s blue. Today, in the grid and in the campaign list, is an accent ring or border on `surface-raised`; past days and events are `surface-alt` with `ink-muted` text, still struck through or labelled so colour is not alone; blank cells are `surface-sunken`; the grid's weekday header is a Cinzel eyebrow. A date system's default badge is a gilt outline chip, the universal one a muted `surface-alt` chip, and the anchor-changed notice a `surface-alt` box with an `ornament` border, like T5's notes. The list/month switch is accent-filled when current. The dashboard's count cards are a sunken panel with a gilt icon, a Cinzel eyebrow title and the number on raised parchment. The error and not-found pages, the credits page and the world page take `ink-muted`, Cinzel headings, accent links and an accent-filled "back" link. The two form error summaries are a `danger` border and text on raised parchment; the rich-text editor's frame is a control (`rule-strong`, focus ring on the frame, no hover shadow) and its toolbar's pressed button is accent-filled; `ImageInput`'s drop zone is `rule-strong`, `accent` while a file is dragged over it; `Spinner`'s default bar is `accent`. What stays on the allow-list is slice 8's (auth and accounts) and the content colours: `magicColors.ts`, `dhDomainColours.ts` and the two tests that assert them (`getOptionColorClass.test.ts`, `DhDomainCardView.test.tsx`).

8. **Auth and accounts**, then delete the allow-list and set the page ground (`body`) to `surface`/`ink` in `global.css`.

   **Done 2026-12-09.** The login and sign-up panels are raised parchment with a `rule` border; the login inputs match the form inputs (`rule-strong` border, `surface-raised` fill, `ink-muted` placeholder and icon, focus ring), its error is `danger` and its links `accent`. The accounts page takes the list pages' table header (Cinzel eyebrow, `ink-muted`, 2px accent rule) with `surface-alt` zebra rows on a raised panel; the new-account form and the own-account page's two forms are raised panels with Cinzel headings, their hints `ink-muted`. The forbidden page is drawn like the not-found pages. **The page ground is parchment:** `body` is `surface`/`ink` in `global.css`'s `@layer base`, not classes on the layout's `<body>`, so it also reaches `app/not-found.tsx` (which gets Next's implicit `<body>`) and every story, whose axe check now measures against the real ground. With every page on tokens, only one story failed on the new ground: the vendored shadcn drawer, whose `bg-background` names a token this app never declared, so its panel was transparent over the dimmed page; it is `surface-raised` now. **The allow-list is not deleted, deliberately:** it keeps the four content-colour files (`magicColors.ts`, `dhDomainColours.ts` and the two tests that assert them), since a deity's magic colour and a domain's colour are campaign data mapped to palette classes, not chrome. Left outside this spec: `useGeolocation.ts`'s hard-coded `#3b82f6` circle, in the vendored and unwired map hooks.

## 10. Open questions for the DM

1. ~~One accent for every system, or one per system?~~ **Answered 2026-12-08: one accent (rubric red) for every system.** A per-system accent stays possible later as new values for the same tokens (ADR-0022).
2. ~~Sidebar brand?~~ **Answered 2026-12-08: "Campaign Settings" for now**, the app's name, not the world's. The canvas's "Hellshgaz / Cronache del mondo" is not carried into code.
