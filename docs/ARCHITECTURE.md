# Architecture

**Last updated:** 2026-08-13

This document describes how Campaign Settings is put together today, and marks the places where the intended design and the current implementation diverge. Divergences are tagged **[GAP]** and tracked in [`TECH_DEBT.md`](./TECH_DEBT.md).

---

## 1. High-level shape

Campaign Settings is a Next.js App Router application with no separate backend. Server Components read directly from Postgres through Prisma; Server Actions write to it. There is no REST API layer for domain data. The route handlers are one DELETE endpoint per domain (spells, magic items, NPCs, deities and — since SPEC-006 — factions), two read-only GeoJSON endpoints for the map, and — since [ADR-0008](./adr/0008-map-image-storage.md) — two for map images: an authenticated `GET` that streams an uploaded map, and the upload endpoint itself — and, since [ADR-0017](./adr/0017-record-images.md), the same pair for record images (`/api/record-images`), plus a read by image id (`/api/record-images/by-id/[id]`, SPEC-020 T3) — and, since [SPEC-033](./specs/033-export.md) T1, a DM-only `GET /api/export/[pageType]` that writes a list's records, or with `?id=` one record, as Markdown — and, since T3, a DM-only `GET /api/export` that returns the whole setting as a zip ([ADR-0024](./adr/0024-fflate-for-the-setting-archive.md)), with its counterpart, a DM-only `POST /api/import` that previews (`?dryRun=1`) or runs the import of one (TD-175). `find app/api -name route.ts` is the current list.

```
Browser
  │
  ├── RSC payload ────────► Server Components ──► Data layer ──► Prisma ──► Postgres
  │               (app/[locale]/dashboard/[system]/**)  (app/lib/data)
  │
  ├── Server Action POST ─► Mutations ───────────► Prisma ──► Postgres
  │                          (createX/updateX)
  │
  └── fetch() ────────────► Route handlers ──────► Prisma / GeoJSON files
                             (app/api/**)
```

Auth is enforced by `proxy.ts` (Next.js 16's renamed middleware) at the edge, before any of the above runs.

### Routing: locale, then game system ([ADR-0006](./adr/0006-bilingual-ui.md), [ADR-0013](./adr/0013-game-systems.md))

Every dashboard URL names a locale and a game system: `/dashboard/dnd5e/spells` (Italian, unprefixed under next-intl's `localePrefix: "as-needed"`) and `/en/dashboard/dnd5e/spells`. The pages live in `app/[locale]/dashboard/[system]/**`; `[system]/layout.tsx` 404s a param that is not in `GAME_SYSTEMS` (`app/lib/definitions/GameSystem.ts`: `dnd5e` and, since SPEC-021 T1, `daggerheart`) and renders `SideNav`, whose `SystemSwitcher` changes the segment (`i18n/switchSystemPath.ts`).

- **Building links.** `dashboardPath(system, "/spells")` in `i18n/dashboardPath.ts` is the only place a dashboard path is spelled out; hand its result to next-intl's `Link` / `redirect` / `useRouter` (`i18n/navigation.ts`), which add the locale. Server components take the system from `params`, client components from `useGameSystem()` (`app/lib/hooks/`). `i18n/dashboardPaths.test.ts` scans the source AST and fails on any other `"/dashboard…` literal; its allowlist holds the files that predate the segment (SPEC-018 T2 part B empties it).
- **URLs without a system.** `proxy.ts` runs next-intl's middleware, then `systemRedirectPath`, then the auth gate: a `/dashboard` path whose next segment is not a system gets a **307** to the same path with `DEFAULT_GAME_SYSTEM` inserted, query string kept. No cookie — a link that dropped its system lands visibly on the default. It runs before the auth gate so the login page's `callbackUrl` already carries the system: sign-in redirects from a Server Action, whose target Next resolves server-side, so a legacy callback would render the right page under the old address. An unknown system (`/dashboard/foo/spells`) ends in a 404 the same way.
- **Catalogues.** A `pagesConfig` entry with a `system` belongs to that system; one without is shared. The catalogue route directories (`spells`, `magicitems`, `treasures`, Daggerheart's `domains` and `domain-cards`, and their `admin/` twins) each have a one-line `layout.tsx` calling `assertPageSystem`, which 404s the page under any other system. `isPageInSystem` (`app/lib/config/`) is the one predicate behind that 404, search, the switch, the sidebar entries (`nav-links.tsx`'s `page`) and the overview cards, so none of them offers a page the system does not have. Daggerheart's tables carry a `dh` prefix (`dhDomain`, …; SPEC-021 §6) so unprefixed tables keep meaning 5e.

---

## 2. The metadata layer

This is the core abstraction of the project and what distinguishes it from a generic CRUD scaffold. One declaration per field drives form rendering, list display, filtering, sorting and query construction.

### The declaration

Every field is a `PageMeta` object:

```ts
{
  metaField: "level",                 // English identifier, Italian label — ADR-0005
  label: "Livello",
  defaultValue: 0,
  fieldType: FieldType.integer,       // integer | string | boolean | array
  controlType: ControlType.Select,    // Text | Textarea | RichText | Select | Multiselect | Bool
  options: levels,                    // SelectOption[] for select controls
  validator: z.number().int(),        // Zod schema
  getDatum: (datum) => getDataLabel(levels, datum),  // value → display label
}
```

Since TD-08 this is a **discriminated union on `fieldType`**, so `defaultValue`, `validator`, `options` and `getDatum` are correlated with it: `fieldType: FieldType.array` with `validator: z.string()` no longer compiles.

### The composition chain

```
app/lib/config/spells/SpellsMeta.ts     one file per domain, keyed by SpellMetaField enum
app/lib/config/deity/deityMeta.ts
app/lib/config/npc/npcMeta.ts
app/lib/config/magicitem/magicItemMeta.ts
                    │
                    ▼  spread into a flat registry, plus shared fields (id, name, description)
app/lib/config/pageMetaFields.ts        `satisfies Record<string, PageMeta>` — the
                    │                    literal type survives, so MetaConfigKey is
                    │                    the union of the real field names
                    ▼  ordered per page
app/lib/config/pagesConfig.ts           Record<PageType, MetaConfigKey[]>
                    │                    keys, not values — see the note below
    ┌───────────────┼───────────────┬──────────────────┐
    ▼               ▼               ▼                  ▼
  Forms          Lists           Filters            Queries
  EntityForm     EntityList      useFilterController getQuery.ts
                 EntityLibrary                       → Prisma where/orderBy
  InputComponent SortableHeader
```

### Consumers

| Consumer               | File                                                                      | What it uses                                                                                                                                                                                                               |
| ---------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Form rendering         | `app/features/records/forms/EntityForm.tsx` → `inputs/InputComponent.tsx` | `controlType`, `label`, `placeholder`, `defaultValue`, `options`                                                                                                                                                           |
| Value display          | `app/components/data-display/DescriptionItem/`, `XxxCard.tsx`             | `getDatum`                                                                                                                                                                                                                 |
| List columns & sorting | `app/features/records/list/EntityList.tsx`, `SortableHeader.tsx`          | `label`, `metaField`, `options`/`optionTable`, via `listConfig`                                                                                                                                                            |
| Filtering              | `app/lib/hooks/useFilterController.ts`                                    | `fieldType`, `options`                                                                                                                                                                                                     |
| Query building         | `app/lib/data/getQuery.ts`                                                | `fieldType` → `hasSome` for arrays, equality otherwise; a URL sort key only if `listConfig`'s `sortableKeys` lists it (TD-189)                                                                                             |
| Reader scope           | `app/lib/data/visibility/readerQuery.ts`                                  | `dmOnly`: blanked and unfilterable for a player; a player's npc, deity, magic-item or faction list takes no `sortFields` (TD-171). The catalogue lists keep `getQuery`'s checked sort: they have no `dmOnly` field to leak |

### The boundary: what the layer does not cover (ADR-0011)

Those four consumers are also the layer's limit. A `PageMeta` describes one scalar field of one flat record, and `fieldType: array` means an array of scalars — an incantesimo's classes — not an array of rows. No variant's value is a collection of records.

So **ordered collections of rows, edited inline inside a parent's page — and the single-record "root" pages that only ever create or show one thing, never list or filter many — stay outside the metadata layer** and are rendered by dedicated components. SPEC-013's `campaign`, `adventure`, `scene`, `sceneCreature` and `loot` are the domains that live there, under `app/features/campaigns/`. [ADR-0011](./adr/0011-inline-collections-outside-the-metadata-layer.md) carries the reasoning, the alternative it rejected (a fifth `PageMeta` variant that three of the four consumers above would have to special-case as inapplicable) and the condition that reopens the question.

The test to apply to something new, so the case is checked rather than the argument re-run:

| Question about the thing being added                  | Metadata layer | Dedicated components |
| ----------------------------------------------------- | -------------- | -------------------- |
| Has a list page, a form and header filters of its own | yes            | no                   |
| Exists only inside a parent's page                    | no             | yes                  |
| A Prisma `where` clause is built from it              | yes            | no                   |

SPEC-013's `treasure` catalogue is a flat domain and sits on the left. `campaign`, `adventure`, `scene`, `sceneCreature` and `loot` all sit on the right: a campaign is a record created from a list page (SPEC-032) and shown as a position-ordered ladder, not a filterable admin list, and `adventure` follows it for the same reason (ADR-0011, amended 2026-08-19 — the ADR's first version put these two on the left, which contradicted SPEC-013 §5 from the day it was written). `app/features/campaigns/CampaignForm.tsx`/`AdventureForm.tsx`/`AdventureLadder.tsx`/`CampaignHeader.tsx` (T7) are the dedicated components for the first two; `AdventureInfoForm.tsx`/`AdventureHeader.tsx`/`SceneForm.tsx`/`SceneList.tsx`/`SceneCreatureForm.tsx`/`SceneCreatureList.tsx`/`LootForm.tsx`/`LootList.tsx` (T8) are the scene/creature/loot editor, on `app/[locale]/dashboard/[system]/adventure/[adventureId]/page.tsx`; a campaign's own page is `campaign/[campaignId]/page.tsx` and `campaign/page.tsx` is the list (`fetchCampaigns`, `fetchCampaignById`). `BudgetPanel.tsx` (T9, a server component reading `getBudgetTotals` fresh on every render) and `CheckOffControl.tsx` (T9, a client wrapper around the generic `CheckboxInput` plus `setSceneAwarded`/`setSceneCreatureAwarded`/`setLootTaken` and `router.refresh()`) complete the adventure page.

**Shared either way:** the Zod `validator` and the label key of every scalar field. A bespoke editor consumes those declarations; it may not invent its own. Nothing in the compiler enforces that half — a label or a validator restated by hand inside a component is exactly the drift ADR-0011 says to watch for, and it is the signal to revisit the decision.

This is the one exception to `CLAUDE.md`'s "never bypass the metadata layer", not a general licence: a field hand-written into a component of a domain that _does_ fit the layer is still the regression the rule exists to prevent.

### The `validator` is executed (TD-02)

Every `PageMeta` carries a Zod schema, and since TD-02 those schemas actually run. `app/lib/data/validation/buildEntitySchema.ts` composes them per entity:

- `buildCreateSchema(pageType)` — the full payload, every declared field required.
- `buildUpdateSchema(pageType)` — the same fields made optional, plus a required positive `id`, because an update only carries the fields the user edited.

Each `create*` / `update*` mutation `safeParse`s first and returns a `MutationResult` — `{ ok: true }`, or `{ ok: false, errors }` carrying a field-keyed map of **message keys, never prose** (`FieldErrors`, TD-124): `toFieldErrors(parsed.error)` turns Zod's issues into keys under `common.fieldErrors`, a schema's custom `message` is itself such a key, and the data layer's own refusals are written with `fieldError("key", values)`. The keys are listed once in `FIELD_ERROR_KEYS`; `FormErrorSummary` (given the domain's own `meta` outside the metadata layer, ADR-0011; or `resolveFirstFieldError`, for a one-line toast) translate them at the render boundary, per ADR-0007. Nothing reaches Prisma on failure. Route `:id` segments go through `parseIdParam`, which returns 400 rather than letting `parseInt("abc")` reach a query as `NaN`.

**Note for anyone extending this:** the schema is keyed by each field's real name, and since TD-08 that key is compiler-verified — `MetaConfigKey` is the union of the actual registry keys, so a wrong one is a compile error rather than a filter that silently stops filtering. `buildEntitySchema` reads `pagesConfig` directly; the duplicate field list TD-02 had to carry as a workaround is gone.

> **What this note used to say, because the failure mode is instructive.** It read
> that `metaField` was unreliable (camelCase where the key was lowercase) and that
> `pagesConfig` "is unimported and nine of its entries resolve to `undefined`".
> Both were true when written and both were fixed by TD-08: `pagesConfig` now
> holds keys instead of values, has three importers, and every entry is checked.
> The `sottoclassi` field the old text used as its example no longer exists — it
> was an unpopulated duplicate of `circle`, removed by TD-26 and dropped from the
> database by TD-11.

**✅ Closed (TD-02b, 2026-07-31; verified again 2026-09-22):** environment variables are parsed by a Zod schema in `app/lib/config/env.ts`, and an imported GeoJSON file goes through the schema check in `app/modules/maps/lib/utils/poiGeoJSONFile.ts` — which `WorldMap` used to skip until TD-128. POIs were moved to Postgres and validated at the Server Action boundary by TD-14, like every other mutation. What is left is the `as` casts on Prisma results, which are an assertion about the shape the client already guarantees, not an unvalidated boundary.

### ✅ Closed: `PageMeta` was loosely typed (TD-08)

This was the largest **[GAP]** in this document. `getDatum` and `validator` were typed against `any`/broad unions, so `fieldType: FieldType.array` with `validator: z.string()` compiled fine.

`PageMeta` is a discriminated union on `fieldType` now, the registry keys survive inference, `getQuery` is generic over the Prisma where type, and **the `any` count is zero** with `no-explicit-any` enforced as an error. Turning the union on surfaced four real defects no test would have caught — eight deity fields declared `integer` while defaulting to `""`, two call sites passing the wrong type to `getDatum`, a dead tutorial field, and a `SelectOption.value` that could not express a numeric default.

---

## 3. Data access layer

`app/lib/data/<domain>/` holds one function per operation, one per file:

```
fetchFilteredSpells.ts   list + filter + sort + paginate
getSpellsCount.ts        total for pagination
createSpell.ts           "use server"
updateSpell.ts           "use server"
deleteSpellById.ts       plain function, called from the route handler
```

Shared helpers:

- `getQuery.ts` — turns validated search params + a list of enabled meta fields into a Prisma `{ where, skip, take, orderBy }` object. With `{ searchAliases: true }` (a page whose records carry aliases, `hasSearchAliases`) the free text matches the name **or** the aliases, nested in an `AND` so a reader's own top-level `OR` cannot replace it (SPEC-041 T3).
- `validateParams.ts` — Zod-validates and coerces the raw `searchParams` record.
- `getItemsCount.ts` — generic count. It takes the same `searchAliases` flag as its list's `getQuery` call, so the header count and the rows agree on an alias-only match.

`connections/prisma.ts` (the Prisma singleton) is the **only** database connection. TD-06 removed the parallel raw-`postgres` driver — `connections/sql.ts`, the inline client in `auth.ts`, and `app/lib/data.ts` — so `DATABASE_URL` is now the single connection string.

### ✅ Closed: pagination read the table twice with independently built queries (TD-12)

`fetchFilteredX` and `getXCount` each carried their own copy of the filterable-field list, and **two of the four had already diverged** — the spell count was missing `name`, and the NPC count listed four of the twelve fields the NPC fetch used. The effect was reachable by editing a URL: `?title=Arcivescovo` reported "119 di 119" above zero rows, with pagination offering thirteen pages of nothing.

The list is declared once in `app/lib/config/queryFields.ts` and read by both. A shared `where` clause was preferred over `prisma.$transaction([findMany, count])` because TD-30 moved the rows behind a `<Suspense>` boundary so they stream, while the count is awaited in the page for the header — one transaction would give that up.

---

## 4. Presentation layer

```
app/components/<family>/<Name>/   domain-free kit: buttons, forms (Field, TextInput, Select, …),
                                  cards, labels, images, icons, feedback, overlays (Dialog,
                                  DisclosureMenu, ActionsMenu), navigation, layout, data-display,
                                  typography — one folder per component, story and test beside it
app/features/records/             the metadata-driven machinery: list/ (EntityList, EntityLibrary,
                                  ListPage, LibraryRow), filters/, dialogs/, forms/ (EntityForm,
                                  inputs/, controlResolvers), EditRecordDialog, NewRecordPage
app/features/<domain>/            XxxCard + the form's field layout, and a domain's bespoke pages
                                  (campaigns, calendar, geography, daggerheart/<domain>, …)
app/features/app-shell/           DashboardHeader + navSections (SPEC-037), switchers, account menu
app/features/dashboard/           overview cards, NextSessionCard, RecentlyUpdated
app/features/auth/                LoginForm
app/styles/                       global.css (@theme tokens, @utility), fonts.ts, Foundations story
```

**Layout since SPEC-044 ([ADR-0030](./adr/0030-components-by-family-features-by-domain.md)).** `app/ui/` is gone (T22). Lint forbids `components/` from importing `features/` or server code.

### ✅ Closed: the per-domain quartets were ~80% duplicated (TD-09)

Each domain used to carry a near-identical `XxxCard` / `XxxList` / `XxxLibrary` / `XxxForm`. Three generic components replaced them, driven by declarations in `app/lib/config/` (`listConfig`, `formFields`): **`EntityList`** for the admin tables, **`EntityLibrary`** for the public card lists, **`EntityForm`** for the form shells — 444 lines of list code and four page-manager hooks (421 lines) deleted.

**The field layout deliberately stays per-domain.** Encoding a field arrangement as configuration would move CSS into data; what was removed is the boilerplate around it. The duplication had already cost six real defects, all found by putting the copies side by side — including a deities column reading the wrong field through the wrong metadata, and the mount effect that silently filtered the spell list ([[TD-27]]).

`app/lib/hooks/usePageManager.ts` is now the single hook owning form state; the four per-domain wrappers are gone.

### Formatted text (SPEC-019, [ADR-0016](./adr/0016-formatted-text-as-sanitised-html.md))

Every multi-line description is a `ControlType.RichText` field: edited with `RichTextInput`, validated (and sanitised) by `richTextValidator`, displayed with `renderRichText` — never with `dangerouslySetInnerHTML`. Record links in that text resolve **per page**: a Server Component wraps what it renders in `ResolvedRecordLinks` (`app/features/richText/`) with the formatted values it shows — `richTextValuesOf(pageType, rows)` for a metadata-layer domain — which reads each linked domain once and mounts the provider. Text loaded client-side (the map) uses `ClientResolvedRecordLinks` instead, through the `resolveRecordLinks` Server Action. Without a provider, links render as their text. **A new page that shows a formatted field must mount one of the two**, or its links silently render as plain text.

### The maps module

`app/modules/maps/` is deliberately self-contained and does not participate in the metadata system:

```
modules/maps/
├── components/
│   ├── map/              LeafletMap, LeafletMarker, LeafletGeoJSON, LeafletTileLayer,
│   │                     MapControls, MapSearchBar, MapPOIPanel, MapDetailsPanel,
│   │                     MapMeasurementPanel, MapContextMenu, MapErrorBoundary, MapMain,
│   │                     MapLoadingSpinner, MapThemeSwitcher, MapTileSwitcher, MapTopBar, MapUser
│   ├── providers/        ThemeProviderWrapper
│   └── ui/               drawer, dropdown-menu, sonner
├── constants/            map-config, place-kinds, poi-categories, tile-providers, linkable-entities
├── contexts/             MapContext, ThemeContext
├── hooks/                useLeafletMap, useMapMarkers, useMapControls, useMeasurement, usePOIManager,
│                         useGeolocation, useSafeMapOperations, useTheme, useDrawArea,
│                         useMapContextMenu, useMapTileProvider, useNavigableChildren, useUnplacedChildren
├── lib/
│   └── utils/            deriveEntityAncestry, toStackEntry, coordinates, footprint, placeMapView,
│                         validation, maps
└── types/                map, poi, theme, components, poiSchema
```

This is the best-structured area of the codebase — error boundary, defensive hook wrapper, typed constants, clean separation. **Use it as the reference standard when refactoring the other domains.**

**The world tree is now split into `zone` (containment) and `poi` (landmark leaf)** (SPEC-008; [ADR-0010](./adr/0010-entity-location-as-stored-reference.md), amending SPEC-004's single polymorphic table, [ADR-0009](./adr/0009-world-tree-as-one-polymorphic-table.md)). `zone` holds every navigable place — the universe root, planes, regions, cities — self-referential via `parentId` (`onDelete: Restrict`) for containment, and carries its own map (`mapImage`/`mapBounds`/`mapInitialView`/`mapInitialZoom`). `poi` is now landmark-only (an inn, a shrine): no `parentId`, no children, `zoneId` required. Neither table has a `kind`-discriminated entity pin anymore, and `poi` no longer has a `linkedType`/`linkedId` pair — a landmark linking to an entity (TD-14/SPEC-002) was dropped as part of the split (confirmed with the maintainer 2026-08-08). `LINKABLE_ENTITY_TYPES` (`constants/linkable-entities.ts`) survives repurposed: it now backs the assignment modal's domain picker (which entity type to attach a location to), not the old POI-links-to-entity feature.

POIs are persisted in Postgres, not `localStorage` — `usePOIManager.ts` writes through `createPoi` / `updatePoi` / `deletePoi` / `fetchPois` (`app/lib/data/maps/`) with optimistic client state.

**A record's location is stored, not derived.** `npc`/`deities` carry `zoneId`/`poiId` directly (nullable FKs, independent rather than mutually exclusive — see ADR-0010), set by a two-step assignment modal (Zone required, POI optional, scoped to the chosen Zone) reachable from both the admin list and the map. `npc.location`/`deities.location`/`deities.residence` are **gone** — SPEC-004's T5b dropped them and their enum vocabularies on 2026-08-08 (migration `20260808160000_drop_legacy_npc_deity_location_columns`), so the FK pair is the only stored answer now. _(This paragraph said those columns "still exist as columns today, removing them is SPEC-004's T5" until 2026-08-13, five days after the drop and in direct contradiction of `ROADMAP.md`, which recorded T5b as closing the spec.)_ The current answer to "where is this NPC" walks the FK chain rather than a `zone.parentId` pin: `deriveEntityAncestry` (`app/modules/maps/lib/utils/`) takes each entity's `zoneId`/`poiId`, and `fetchDerivedAncestry` (`app/lib/data/maps/`) supplies the `zone`/`poi` rows it walks — the landmark POI's own title first if `poiId` is set, then every `zone` ancestor up to the root, nearest first. `EntityList` merges the result into the NPC/deity admin lists as a `derivedLocation` column: declared in `pageMetaFields` so the existing list-rendering machinery can render it, but deliberately absent from every `pagesConfig` entry, so `buildEntitySchema` never treats it as part of the writable payload — read-only by construction, not convention. The admin list's `location` field also sorts (`ORDER BY zone.title`) and filters (two-step Zone→POI, "Sconosciuta" as its own option) on the same `zoneId`/`poiId`.

Places themselves — including the tree's navigable nodes — are **deliberately outside the metadata layer** (`pagesConfig`/`formFields`/`listConfig`): a place is a map annotation edited from a panel, not a browsable, filterable catalogue page.

### The calendar (SPEC-014)

**Time is one number.** Every date is stored as a **universal day** — an integer day count from the dawn of time, plus a nullable hour — never as a year/month/day triple ([ADR-0015](./adr/0015-time-as-a-universal-day-number.md)). A **date system** (`dateSystem`: 12 month names, 7 weekday names, an anchor year and era labels) is only a way of _reading_ that number; the seeded universal count cannot be deleted, and exactly one system is the default. Years are 365 days in every system, so a date system shifts the year number and renames, never re-divides.

```
app/lib/calendar/        pure maths, no Prisma, no copy: universal day ↔ date, weekday,
                         moon phase, zodiac sign (ranges in docs/domain/calendar.md),
                         formatWorldDate, eventTiming (past/current/upcoming),
                         occurrencesBetween / yearlyOccurrencesIn (yearly events),
                         buildMonthView (the grid's weeks), parseMonthGridParams
app/lib/config/calendar/ date system, settings and campaign-today validators and label keys
app/lib/config/calendarEvent/  calendarEventMeta (shared by both event kinds),
                         worldHistoryLinkMeta, campaignEventOwnerMeta
app/lib/data/calendar/   the actions (auth → Zod → ownership/link checks) and reads
app/features/calendar/   WorldDate, WorldDateInput, DateSystemToggle, EventList,
                         MonthGrid and the per-page wrappers around them
```

**One table, two kinds of event.** `calendarEvent` with `campaignId = null` is **world history** (`/world/history`; links to places, NPCs, deities, factions); with a campaign it is a **campaign event** (`/campaign/<id>/calendar`; optional adventure and scene, no world links). Each page's actions find only their own kind (`findWorldHistoryEvent` / `findCampaignEvent`), so neither can touch the other's rows. `/world/calendar` edits the date systems and the moon's reference day. None of the three is a `pagesConfig` page: the lists group by year and month in the displayed system, filter by link rather than by column, and need the bespoke date control — but every field still declares its `PageMeta` validator and label key, which the bespoke forms consume (ADR-0011's rule, as `docs/specs/014-calendar-and-timeline.md` §10 T4/T5 record).

**Which system dates are shown in is a cookie, not stored data.** `DateSystemToggle` writes `worldDateSystem` (a system id, one year, `SameSite=Lax`) and calls `router.refresh()`; Server Components read it through `readDisplayDateSystemId` and `resolveDisplayDateSystem` (a stale id falls back to the default), so the first render is already in the chosen system. `localStorage` was rejected because it forces client-only rendering and a flash of the default.

**Two views, one URL.** `?view=grid&year=<universal>&month=<1–12>` shows `MonthGrid`; the year is universal, so the month survives the toggle. The grid reads only its month (`eventsInRangeWhere`, which also brings yearly events first held earlier) and places a yearly event on every year's occurrence; the campaign list does the same over the years it shows through `yearlyOccurrencesIn`. `MonthGrid` is an ARIA grid with one roving Tab stop — arrows, Home/End, PageUp/PageDown (`monthGridKeyTarget`) — and its moon and zodiac glyphs are `aria-hidden` beside their words.

---

### The encounter builder's on-the-fly state (SPEC-031)

**The adventure page's party size and creature counts live in `localStorage`, by the DM's choice** ([SPEC-031](./specs/031-encounter-builder.md) §9, second answer 2) — the one place the app keeps state there. It is not a record: it changes the difficulty readout and nothing stored. `useEncounterAdjustments` reads one key per adventure through `useSyncExternalStore`, whose server snapshot is "no overrides", so the server renders the stored values and the browser's overrides apply after hydration, with no mismatch. The date-system toggle above rejected `localStorage` for exactly that flash; here it is accepted, because the overrides are a working aid that must not reach the database or another browser. Every access is in a `try`; a refused write is kept in memory for the visit. `EncounterAdjustmentsProvider` shares it between `PartySizeControl` and `SceneList`, and a component outside the provider prices from its props.

### The quick-reference panel (SPEC-040)

**A DM's pins are a `pin` table keyed by `(userId, system, domain, recordId)`, with no foreign key to the record** ([SPEC-040](./specs/040-quick-reference-panel.md) §6; the pair follows [ADR-0026](./adr/0026-session-note-mentions-as-a-derived-table.md)): each pinnable domain's delete removes the record's pins in the same transaction, and every read skips a pin whose record is gone. **The panel is mounted by the `[system]` layout, for a DM only**, through the header: `QuickReferencePanel` (a Server Component) reads the pins and each record through the domain's own list reader (`fetchPinnedEntries`, one `?id=` read per pin), and draws each with the list page's own row (`PinnedRow`, which is why the Daggerheart libraries' rows are components of their own). `QuickReferenceDrawer`, the client shell, owns only open/closed and the `p` key. Pin, unpin and reorder revalidate the dashboard (ADR-0014), so the layout re-renders the panel with the action's response; no client fetch. `LibraryRow` lays itself out with a container query, not the viewport, because the same row sits in a list page and in the 28rem drawer. The search page pins too: it mounts `ResolvedPins` with no domain, and each result group asks `PIN_DOMAIN_OF_SEARCH` which list page's domain it is, so places and the Daggerheart groups that cannot be pinned draw no toggle.

## 5. Auth flow

```
Request
  │
  ▼
proxy.ts  matcher: everything except /api, /_next/static, /_next/image, favicon.ico, *.png, *.jpg, *.jpeg
  │
  ▼
systemRedirectPath  →  307 to /dashboard/dnd5e/… when the system segment is missing
  │
  ▼
authConfig.callbacks.authorized  →  !!auth?.user  (true / false)
  │                                  (redirects to /login via pages.signIn)
  ▼
Route renders
```

Login: `app/login/page.tsx` → `login-form.tsx` → `authenticate()` server action → `signIn("credentials")` → `authorizeCredentials()` (`app/lib/auth/`) → Zod-validate email/password → `getUser()` → `bcrypt.compare` → refused unless `active` (SPEC-022).

### Guards at the boundary (TD-01, SPEC-022)

The proxy matcher excludes `/api`, so it cannot cover route handlers or Server Actions. TD-01 guards each write path where it lives, and SPEC-022 T1 made every guard role-aware ([ADR-0020](./adr/0020-roles-in-the-session-and-four-guards.md)):

1. **Route handlers**: every handler calls `requireApiDm()` (`app/lib/auth/requireApiDm.ts`), which returns 401 without a session and 403 for a player. `app/api/countries/**` stays open: it is read-only GeoJSON.
2. **Server Actions**: every mutation calls `requireDm()` (`app/lib/auth/requireDm.ts`). It throws `UnauthorizedError` without a session and `ForbiddenError` for a player. _(`grep -rl "requireDm()" app/lib/data` is the current list; counts written here went stale twice.)_ The domains' `delete*ById` helpers are internal to their guarded route handlers and are not guarded again. The maps domain's own deletes (`deletePlace`, `deletePoi`) are Server Actions and call `requireDm()` themselves.
3. **Pages**: the proxy re-reads the account for every signed-in request under `/dashboard` (`dashboardAccess`). A disabled or deleted account goes to the login page. A player is rewritten to `/[locale]/access-denied`, whose `forbidden()` renders `app/[locale]/forbidden.tsx`: a 403, a sign-out button, and no page data. A Server Action's POST is rewritten too (TD-172), since an action that sets a cookie re-renders the URL it was posted to; signing out from the 403 page posts that page's own action. A DM previewing a campaign (SPEC-045) gets the same page, with a button that leaves the preview. A player is let through only to `PLAYER_PAGES` (`app/lib/auth/playerPages.ts`): since SPEC-022 T8, every page outside R15, each reading through the reader's scope. The DM-only sections (`admin/`, `campaign/`, `treasures/`, `world/`, the account page) call `requireDmPage()` in their own layouts as a second layer. It is not the boundary, because a page's data renders in parallel with its layout ([ADR-0020](./adr/0020-roles-in-the-session-and-four-guards.md)).
4. **Public pages**: a signed-out request reaches only `/login` and `/signup` (SPEC-022 T4). The sign-up's `requestDmAccount` is the one Server Action without a session. It creates an inactive DM, and `CLAUDE.md` rule 1 records it as the exception.
5. **The session is fresh.** `auth.ts`'s jwt callback (`app/lib/auth/sessionCallbacks.ts`) re-reads `role` and `active` from the row on every `auth()` call and ends the session of a disabled, deleted or role-less account, and any session opened with an earlier password (`passwordFingerprint`, TD-181; the proxy's `dashboardAccess` checks the same). Sign-in (`authorizeCredentials`) refuses an inactive account.

**The rule for new code:** a new read path is the DM's until it takes the viewer. SPEC-022 T7/T8 open the dashboard's read paths to players one at a time, each with a test that a player sees only what their campaign has been shown. A read path a player can reach asks `getVisibilityScope()` (`app/lib/data/visibility/`): `{ kind: "all" }` for the DM, else the campaign's id and its visible zones and landmarks (inheritance applied). `revealedWhere(scope)` is the `where` fragment for the four revealed-one-by-one domains. A page joins `PLAYER_PAGES` only once every read path it reaches takes the scope.

### Authorisation: roles now, visibility next

Roles exist since SPEC-022 T1 (`users.role`: `dm` | `player`; `users.active`). Accounts (T2–T4), campaign membership (T5) and reveals (T6) followed. Since T7–T8 a player reads what the campaign they are viewing has been shown (`getViewer()`; a cookie names the campaign, checked against their memberships on every read, and a selector in the sidebar switches it; a DM previewing a campaign, SPEC-045, gets the same viewer as its players, while the guards still judge the account; `e2e/campaign-preview-parity.spec.ts` compares the two on every page of `PLAYER_PAGES`): the map, the overview, the search, the four revealed domains and the rules catalogues. DM-only fields are declared `dmOnly` in their `PageMeta`.

**The ownership model this assumes**, stated once here because several decisions rest on it: one DM authors one shared world, with players as future read-only consumers. No entity is scoped to a user — spells, NPCs, deities and (per [SPEC-002](./specs/002-map-poi-persistence.md)) map POIs are all global to the instance. A future multi-DM platform, where each DM has their own maps and content, is the **Multi-campaign support** item in [`ROADMAP.md`](./ROADMAP.md): it adds `campaignId` to every entity at once. Do not give any single entity a private `userId` or ownership column ahead of that work — a second scoping mechanism is harder to unpick than none.

---

## 6. Target architecture

The direction of travel, for reference when reviewing changes:

```
Route (Server Component)
  └─ validated searchParams (Zod)
       └─ Data layer function
            ├─ auth() guard on every mutation
            ├─ Zod validation from PageMeta.validator
            └─ Prisma (single shared where-clause for rows + count)

UI
  └─ Generic metadata-driven components (EntityList, EntityCard, EntityForm)
       └─ Domain config supplies the difference, not duplicated components
```

Principles to hold to:

1. **One source of truth per field.** If information about a field lives in two places, one of them is a bug waiting to happen.
2. **Validate at the boundary.** Every Server Action and route handler validates its input with the Zod schema already declared in the metadata.
3. **Guard every mutation.** No write path without an `auth()` check.
4. **Make invalid states unrepresentable.** Prefer discriminated unions and `satisfies` over `any` and casts.
5. **The maps module is the quality bar.** Other modules should look like it, not the other way round.

---

## 7. Related documents

- [`PROJECT_STATE.md`](./PROJECT_STATE.md) — inventory and current health
- [`TECH_DEBT.md`](./TECH_DEBT.md) — prioritised debt register
- [`TESTING.md`](./TESTING.md) — test strategy
- [`adr/`](./adr/) — decision records
