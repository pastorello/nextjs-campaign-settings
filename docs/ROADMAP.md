# Roadmap

**Last updated:** 2026-08-18

Two rules govern this document:

1. **Phases 1 and 2 ship before any feature work.** The project's problem is not missing features; it is that the existing ones are unverified. Building on an untested base multiplies the debt.
2. **Feature ideas go here, not into the code.** When one is ready, it gets a spec in [`docs/specs/`](./specs/) before implementation.

---

## Phase 1 — Make it correct

**Goal:** the project builds cleanly, runs safely, and CI proves it on every commit.
**Estimated effort:** 12–16 hours.
**Exit criteria:** `pnpm typecheck && pnpm lint && pnpm test && pnpm build` all green in CI, and the E2E suite (TD-24) green as the fifth gate; no unauthenticated write path exists. **✅ All met.** The `e2e` job stopped being `continue-on-error` on 2026-07-26, once TD-23 fixed the migration drift that was killing it at the seed step — so all five gates block a merge today.

**✅ Phase 1 is complete** — all nine items landed between 2026-07-22 and 2026-07-25.

| #   | Task                                                                   | Debt  | Effort |
| --- | ---------------------------------------------------------------------- | ----- | ------ |
| 1   | ✅ Delete dead code and tutorial leftovers                             | TD-06 | S      |
| 2   | ✅ Fix the remaining TypeScript errors                                 | TD-04 | M      |
| 3   | ✅ Migrate Jest → Vitest; get a green suite                            | TD-03 | M      |
| 4   | ✅ ESLint flat config + Prettier + CI workflow                         | TD-05 | S      |
| 5   | ✅ Auth guards on every mutation and route handler, with tests         | TD-01 | M      |
| 6   | ✅ Zod validation wired from `PageMeta.validator`, with tests          | TD-02 | M      |
| 7   | ✅ Pin `next`/`react`/`react-dom`; pnpm only; `package-lock.json` gone | TD-07 | S      |
| 8   | ✅ Playwright set up; 40 tests across 10 files, blocking in CI         | TD-24 | M      |
| 9   | ✅ Rewrite the README as a portfolio README                            | TD-17 | S      |

Order matters. Deleting dead code first removes roughly half the type errors, so step 2 gets cheaper. Getting the test suite working before the security fixes means those fixes land with proof. See the execution order at the end of [`TECH_DEBT.md`](./TECH_DEBT.md).

---

## Phase 2 — Make it good

**Goal:** the code demonstrates deliberate engineering, not just working behaviour. This is the phase that turns "a project that works" into "a project worth showing".
**Estimated effort:** 16–24 hours.
**Exit criteria:** ✅ zero `any` · ✅ coverage above 70% (**70.09% lines as of 2026-08-04**, TD-46 Tier 2 — TD-37–TD-43 closed their per-tier targets, TD-44 re-scoped the remainder as TD-45/TD-46, both now closed) · ✅ the duplicated component quartets are gone · ✅ a keyboard-only user can complete every flow.

| #   | Task                                                                              | Debt   | Effort |
| --- | --------------------------------------------------------------------------------- | ------ | ------ |
| 1   | ✅ `PageMeta` a discriminated union; `any` eliminated, rule now an error          | TD-08  | M      |
| 2   | ✅ Strict flags, cheap batch + `target: ES2022`; `exactOptional…` on too          | TD-20a | S      |
| 3   | ✅ Rename identifiers to English; `png` → `npc`; columns kept via `@map`          | TD-19  | L      |
| 3b  | ✅ Finish it — the 16 Italian identifiers TD-19 missed                            | TD-33  | S      |
| 4   | ✅ Bilingual UI: extract strings, `messages/{it,en}.json`, locale switcher        | TD-21  | L      |
| 5   | ✅ Schema: `createdAt`/`updatedAt`, `@@index` on the name column                  | TD-11  | M      |
| 6   | ✅ Single shared `where` clause for rows and count                                | TD-12  | S      |
| 7   | ✅ Validate the remaining trust boundaries: env, `localStorage`, GeoJSON          | TD-02b | M      |
| 8   | ✅ Typed error hierarchy; correct status codes; `cause` preserved                 | TD-13  | M      |
| 9   | ✅ Real notifications — Sonner promoted to the root layout                        | TD-10  | M      |
| 10  | ✅ Quartets collapsed into EntityList / EntityLibrary / EntityForm                | TD-09  | L      |
| 11  | ✅ `noUncheckedIndexedAccess` — resolved via documented assertions, not coverage  | TD-20b | M      |
| 12  | ✅ Accessibility pass: axe at zero violations + a keyboard audit                  | TD-15  | M      |
| 13  | ✅ Loading and empty states audited (TD-29 skeletons, TD-30 streaming)            | —      | S      |
| 14  | ✅ Screenshots for the README (spell list + map) — orphaned, deleted (see below)  | —      | S      |
| 15  | ✅ Lint warnings 293 → 0; every rule back to `error`                              | TD-22  | M      |
| 16  | ✅ Auth entry point + DB connection bootstrap untested (0%)                       | TD-37  | S      |
| 17  | ✅ Data-layer `fetch*`/`get*Count` untested for 3 of 4 domains                    | TD-38  | S      |
| 18  | ✅ `app/lib/utils/**` pure functions at 51%, target 95%                           | TD-39  | S      |
| 19  | ✅ Domain metadata declarations untested — `npcMeta`/`deityMeta` under 25%        | TD-40  | S      |
| 20  | ✅ `useFilterController` untested; `app/lib/hooks/**` at 52%, target 70%          | TD-41  | S      |
| 21  | ✅ `app/ui/**` behaviour tests — `EntityForm`/`List`/`Library` first              | TD-42  | L      |
| 22  | ✅ `app/modules/maps/**` geometry + hooks (not rendering) → target 50%            | TD-43  | M      |
| 23  | ✅ Re-measured with `coverage.all: true`; confirmed no blind spot, re-scoped rest | TD-44  | S      |
| 24  | ✅ Page-level route components (`dashboard/**`, `WorldMap.tsx`)                   | TD-45  | M      |
| 25  | ✅ `app/modules/maps/components/**` (Leaflet rendering, 737 lines)                | TD-46  | L      |

**Also landed here, found while doing the work** rather than planned: TD-25 (startup DB-reachability check), TD-26 (`sottoclassi`/`circolo` duplication), TD-27 (a hidden `classi=0` filter on the spell list), TD-28 (seed ids), TD-31 (shared mutable `PageMeta.options`), TD-32 (nine minutes a run of CI apt), TD-36 (`.jpg` map tiles blocked by the auth/i18n matcher). That is seven defects surfaced by hardening work — the argument for the phase.

**What is actually left:** nothing — **Phase 2 is complete.** TD-20b resolved without needing maps-module coverage (documented non-null assertions instead, 2026-07-31 — see its write-up in `TECH_DEBT_ARCHIVE.md`). TD-37–TD-43 (opened 2026-08-01) closed every per-tier coverage target; TD-44 (2026-08-02) confirmed the suite's reach isn't undercounted by `coverage.all` and re-scoped the remaining gap to this phase's 70% exit criterion as two dated items: TD-45 (page-level route components) and TD-46 (`app/modules/maps/components/**` Leaflet rendering), both closed 2026-08-04. **Item 2 (TD-20a) was also already done** — `tsconfig.json` carries every flag the row names (`target: ES2022`, `exactOptionalPropertyTypes`, etc.); the ◑ marker here had simply never been updated after TD-20a's own write-up in `TECH_DEBT_ARCHIVE.md` recorded it finished on 2026-07-31.

**Item 14 (2026-08-06):** `docs/screenshots/spells-list.png` and `map.jpg` were orphaned — taken for a README section the 2026-08-01 trim removed (see `CLAUDE.md`'s decisions log) — and nothing in the repo linked to either file. `CLAUDE.md`'s 2026-08-01 entry explicitly rejects re-adding screenshots to `README.md`, so re-linking was never the live option; both files are deleted.

> **Items 3 and 4 were meant to run together, and did not.** This line used to read
> _"Items 3 and 4 are deliberately adjacent: both touch all 54 domain files, and
> doing them in one pass costs far less than two."_ **TD-19 shipped alone on
> 2026-07-30**, so TD-21 now pays the full cost of reopening those files by itself.
> The saving is spent; do not go looking for a way to recover it. The order was
> still the better one of the two — TD-21 now extracts strings against English
> field keys rather than Italian ones.

The order is load-bearing. Item 1 types the metadata layer, which turns the sweeping edits that follow from unverifiable into compiler-checked.

**Item 10 ran early, before items 3 and 4.** The stated constraint was TD-08, which was done, and collapsing four component quartets into one first shrinks the surface the rename has to cover. It also paid for itself immediately: the duplication was hiding six defects, found only by putting the copies side by side.

---

## Phase 3 — Data model and relations

**Goal:** entities reference each other instead of being isolated lists. This is where the app stops being four spreadsheets and starts being a campaign setting.

**Exit criteria** _(added 2026-08-17 — Phase 1 and 2 both declared one; this phase never had, despite being nearly done)_**:** every ✅ item below actually shipped and merged to `main` · the world tree (SPEC-004/008/009/010) is fully navigable, drawable and prunable · cross-entity search (SPEC-011) shipped · the "campaigns as stories" bullet is understood as a recorded decision, not a blocking task (◑, not ✅ — see below) · zero Phase-3-tagged tech debt open **except** items explicitly deferred with a stated reason (TD-78, TD-79 — both documented, neither silently dropped) · the standard four gates (`pnpm typecheck && pnpm lint && pnpm test && pnpm build`) plus E2E all green, same bar Phase 1 set and Phase 2 never lowered. **✅ All met, 2026-08-17.** SPEC-011's two implementation halves (PRs #160/#161) plus the integration fix its own §11 records (PR #165, a Next.js server/client boundary bug invisible to either half's own unit tests, found only by exercising both together in a real browser) are all merged. Re-verified directly rather than assumed from CI: `pnpm typecheck`/`pnpm lint`/`pnpm format:check` clean and `env -u DATABASE_URL pnpm test` green (175 files, 1268 tests) against the merged `main`, with `Build` and `E2E` already green in CI on both merge commits.

**✅ Phase 3 is complete** — every item below shipped or, for the two intentionally-open exceptions, is documented rather than silently missing.

- **✅ Real relations / locations as first-class entities — superseded by the world tree, not abandoned, and now fully shipped.** [SPEC-003](./specs/003-real-relations.md)'s flat `location`/`faction` tables were superseded the day they were drafted, once the DM's actual intent surfaced: a containment hierarchy (`Universe → Plane → Region → City → Dungeon`, each tier carrying its own uploaded map), not a flat entity list. [SPEC-004](./specs/004-world-model.md) ([ADR-0009](./adr/0009-world-tree-as-one-polymorphic-table.md)) built that instead: one polymorphic `poi` tree table holds every place and every NPC/deity pin, `kind` a closed, code-declared vocabulary rather than a lookup table (TD-61's correctness fix — validated option membership — shipped independently and unaffected). MVP through T4 shipped 2026-08-06/07: create-your-world flow, click-to-descend navigation, the richer kind vocabulary (`plane`/`city`/`dungeon`), the 33 legacy places and four legacy maps migrated into the tree, every existing NPC/deity pinned, and a record's location displayed derived from its pin rather than a stored column. **T5b (2026-08-08) closed the spec**: `npc.location`/`deities.location`/`deities.residence` and their enum vocabularies are dropped, so the world tree is now the only source of truth for placement. _(That tree lives in `zone` today, not `poi`: SPEC-008 T8 split the one polymorphic table into `zone` — the places — and `poi` — the landmarks. The sentence above describes SPEC-004 as it was built.)_ _(Related: TD-11, TD-61.)_

- **✅ Map POIs in the database.** POIs moved out of `localStorage` into Postgres, each optionally linked to exactly one entity — `npc` or `deities` today, extensible to locations, dungeons and treasure without a migration per type. Clicking a marker opens the linked entity. Done 2026-08-01. _(TD-14; specified in [SPEC-002](./specs/002-map-poi-persistence.md).)_
- **◑ Campaigns as stories, not as scoping** — a standing architectural decision, not an open Phase 3 task. _(Reframed 2026-08-06 — this entry previously read "Multi-campaign support: a `Campaign` model with `campaignId` on every entity".)_ A campaign is **a storyline that plays out inside the universe**, not a boundary around every record. Each DM authors exactly one universe — that is the root of everything, per [SPEC-004](./specs/004-world-model.md) — and may run several campaigns within it. What exists today are the raw materials: spells, magic items, NPCs, deities and the map. **This cannot close within Phase 3**, and that is by design, not a leftover: plot, sessions and encounters — the raw material a campaign is actually made of — are Phase 4 work that has not been designed yet, and no `campaignId` belongs on any entity until they are. Revisit once Phase 4's session tooling gives this decision something concrete to apply to. **Revisited 2026-08-18 — the decision holds.** [SPEC-013](./specs/013-campaign-management.md) is the concrete thing it was waiting for, and it confirms the framing rather than overturning it: the campaign, its adventures and its scenes get tables of their own, a scene points at a place in the world tree, and no `campaignId` goes on `spells`, `npc`, `deities`, `magicitems` or `zone`.
- **✅ Factions the DM can author.** SPEC-004 T1 shipped the `faction` table and its foreign key; nothing read either until [SPEC-006](./specs/006-factions.md) (shipped 2026-08-10). A faction is an **entity**, not an option list — it has a description, a page of its own alongside the other four domains, and a roster read from `npc.faction` directly. The table-backed-options mechanism (`PageMeta.optionTable`) drives the NPC form's dropdown; the foreign key takes over the membership check `optionValueValidator` used to do, which is what keeps `buildEntitySchema` synchronous. Faction names are content, not translated (like `zone.title`), and a faction has **no** place in the world tree — an emissary of Kang may stand in the orc kingdom. Known gaps, both filed rather than built speculatively: the NPC admin list's faction column lost its header filter (TD-78 — `SortableHeader` had no table-backed equivalent; **restored 2026-09-11** by passing it the option bundle, no bespoke component needed); entity-to-entity links (roster → NPC, NPC card → faction) resolve via `?query=<name>` against the existing list pages, not a new per-entity route — this app has never had one. _(Related: TD-61, TD-74, TD-78.)_
- **✅ Finding records nobody has placed.** Specified in [SPEC-007](./specs/007-placement-backlog.md), shipped 2026-08-10 (PR #142). **The rewrite shrank it to three tasks**, because SPEC-008 shipped both halves the original draft set out to build — the "Sconosciuta" filter and a per-row placement button — a week after that draft was written. What was left was that none of it was findable: an unplaced record's card rendered an empty region, the row button was labelled with a noun, and nothing counted. The DM, asked directly, did not know the button existed. All three landed; two acceptance criteria stayed open and are tracked rather than forgotten — the count does not distinguish "blocked on the parent's map" from any other unpositioned place ([TD-79](./TECH_DEBT.md)), and an entity's location was read through two unreconciled paths (**closed** — [TD-77](./TECH_DEBT.md), 2026-08-13).
- **✅ Making the world drawable — SPEC-007, SPEC-009 and SPEC-010, in that order.** A 2026-08-10 audit against the live database found the thing none of the specs had noticed: **the world is fully described and entirely undrawn.** Forty-two places sit in a correct tree and not one has ever been given coordinates; four of the seven places that have children have no map, and a map can only be set at creation, so those branches are permanently undrawable. Three specs came out of it, and they are a sequence — all three now shipped:
  - **✅** [SPEC-007](./specs/007-placement-backlog.md) — give a place a map after creation (the unblocker), count what is undrawn, and make an unplaced record say so. No schema change. Shipped 2026-08-10.
  - **✅** [SPEC-009](./specs/009-zones-as-areas.md) — a place can be drawn as a rectangle rather than a dot, and containment becomes spatially true: a pin and an area never share ground, so anything inside an area belongs on that area's map, one level down. All five tasks shipped: the `footprint` column and its predicates (T1); drag-to-draw with the create form (T2); a richer presentation of the "would cover these pins" refusal (T3); clicking inside an area descends instead of offering the point flows (T4); resizing/moving an existing area re-runs both checks, closing the last documented gap (T5).
  - **✅** [SPEC-010](./specs/010-deleting-a-place.md) — **there was no way to remove a place from the tree, none, anywhere in the app**, so creating a branch was irreversible through the UI — a prerequisite rather than a nicety, since the DM intends to rebuild the tree's structure from scratch once the other two landed. Shipped 2026-08-13: `poi.lat`/`lng` made nullable so a landmark can be unpositioned the same way a place can (T1); `deletePlace` reparents children/landmarks to the grandparent and detaches entities in one transaction, root undeletable (T2); the confirmation dialog with real counts and its map entry point (T3).

- **✅ Cross-entity search.** Specified as [SPEC-011](./specs/011-cross-entity-search.md) once SPEC-006 shipped, agreed 2026-08-13 with the DM after scoping up from the original four domains to all six (spells, items, NPCs, deities, factions **and places** — the DM chose the larger scope over splitting places into a follow-up). One search box, six grouped result sets capped at 5 with a "see all" link to the domain's own list page; a place result is the one case with no such page, so it instead lands the DM directly on that place's own map via a new ancestor-chain walk and a pre-built `GeographyExplorer` navigation stack. Shipped 2026-08-17 across two parallel implementation PRs (#160 T4, #161 T1-T3) plus one integration fix (#165) a post-merge browser check caught that neither half's own unit tests could — a Next.js server/client boundary violation, since `toStackEntry` originally lived inside a `"use client"` file. _(Related: TD-77, the location-read-path work this spec's place-landing built on top of.)_

---

## Phase 4 — Session preparation

**Goal:** move from reference material to something the DM works _with_ while preparing a session. _(Renamed from "Session tooling" on 2026-09-22, when the play-time tools were dropped: what happens at the table is not this app's job — see_ Explicitly not planned _below.)_

- **Campaign management — designing and running the campaign itself.** ✅ **Shipped 2026-08-19** — specified as [SPEC-013](./specs/013-campaign-management.md) (2026-08-18, all ten tasks closed the following day; see its §11 outcome), built on [`docs/domain/campaign-design-method.md`](./domain/campaign-design-method.md), distilled from the DM's own twenty-adventure spreadsheet. Adventures one per character level, scenes of six kinds anchored to places in the world tree, creatures and treasure per scene, per-level budgets the app totals, and check-off of experience and loot at the table. **This precedes the two items below**: an encounter builder and an initiative tracker both need an encounter to work on, and a scene with its creatures is that encounter — building them first means inventing an encounter model that this spec would then have to replace.
- **The calendar and the timeline.** ✅ **Shipped 2026-09-18** — all nine tasks of SPEC-014 closed (see its §11 outcome). The DM plans a campaign partly as a dated sequence of events — what the antagonists do while the party does something else — and wants that as a feature rather than as prose in a field. Drafted as [SPEC-014](./specs/014-calendar-and-timeline.md) on 2026-09-18 from an interview with the DM (custom date systems anchored to a universal count, moon and a 13-sign zodiac, campaign events and world history, list and month grid); [SPEC-013](./specs/013-campaign-management.md) shipped only a free-text `timeline` field on an adventure, marked provisional so the two did not collide — SPEC-014 T8 (2026-09-18) dropped it once the DM confirmed its text had moved into calendar events. A **session diary** (what actually happened, written after play) is a third, distinct feature, not yet specified.
- **Encounter builder.** Compose an encounter from NPCs with CR-based difficulty calculation. Kept deliberately when the play-time tools were dropped on 2026-09-22: composing an encounter is preparation, done while building the setting, and what it produces is a saved record like any other. ✅ **Shipped 2026-10-02** — specified as [SPEC-031](./specs/031-encounter-builder.md) (agreed 2026-10-01 after two rounds of the DM's answers, all five tasks closed the following day; see its §11 outcome). _The answers reshaped the entry: every creature row in a fight, NPC or not, links out to its statistics (kept in external tools; no monster builder here), and an NPC row also links to the NPC's page; each creature carries its challenge by hand, and every system computes the fight's difficulty from it (5e from CR, by SRD 5.2.1; Daggerheart's Battle Points already shipped as SPEC-030). The adventure page's number of characters and each creature's counted quantity can be changed on the fly, kept only in the browser. The encounter is SPEC-013's fight scene._
- **Session notes.** Timestamped notes linked to the entities they mention. **Specified and agreed 2026-12-17 as [SPEC-039](./specs/039-session-and-campaign-notes.md)**, together with the campaign notes field SPEC-038 left out: a dated session diary per campaign, shared read-only with its players entry by entry (a "Visibile ai giocatori" switch, on by default), whose record links make each record list the sessions that mention it ([ADR-0026](./adr/0026-session-note-mentions-as-a-derived-table.md)); the campaign notes stay the DM's. **Shipped 2026-12-17** (T2–T4, #504–#506 and #508).
- **Quick-reference panel.** Pinned spells and items, one keystroke away. **Specified and agreed 2026-12-17 as [SPEC-040](./specs/040-quick-reference-panel.md):** a DM-only drawer over the current page, opened with `p`, listing up to 30 pinned records per game system (spells, magic items, NPCs, deities, factions and the Daggerheart catalogues, adversaries and environments), saved on the DM's account and ordered by hand. Framed as prep, not play: it reads records and tracks nothing. **Shipped 2026-12-17** (T1–T5, #509, #511, #512, #517 and #518).

**Dropped on 2026-09-22 — initiative tracker, dice roller, random generators.** See _Explicitly not planned_ below: this app is a setting builder, and what happens at the table is not its job.

---

## Phase 5 — Sharing and polish

- **✅ View as the players.** The DM opens the app as one campaign's players see it, to check what has been revealed. A non-goal of SPEC-022, chosen by the DM on 2026-12-23 as the next spec. **Specced as [SPEC-045](./specs/045-view-as-players.md), 2026-12-23; agreed and shipped the same day** (T1–T3).
- **✅ Player-facing read-only view.** Share a location or deity with players without exposing DM-only fields (`secrets`, `motivations`). Shipped 2026-10-01 as [SPEC-022](./specs/022-accounts-roles-and-party-visibility.md) (T7–T8): a player reads every page outside the campaign section, each read path through `getVisibilityScope()`, and DM-only fields are declared `dmOnly` in `PageMeta`. Its §11 left two things open; several campaigns in one system has since shipped (2026-10-14, as [SPEC-032](./specs/032-several-campaigns-in-one-system.md)), so what is still open is a faction "seat", which R6 names but no field holds yet. _(This entry used to read "requires the authorisation model that does not exist today"; corrected 2026-10-12. It kept listing several campaigns as open after SPEC-032 shipped; corrected 2026-12-15.)_
- **Export.** PDF or Markdown of a domain, or of the whole setting. **Specced as [SPEC-033](./specs/033-export.md), 2026-10-15 (draft)** — export and import in one spec, a zip with Markdown, structured data and images; agreed 2026-10-15, every question answered (§9). **T1 shipped 2026-11-04** (a record's and a list's Markdown, from the admin list); **T2–T6 shipped 2026-12-16** (the setting zip, and its import).
- **Import.** From D&D Beyond, 5e.tools, or CSV.
- **Rich text in descriptions.** Shipped 2026-09-19 as [SPEC-019](./specs/019-formatted-text.md): the sanitiser and stored format ([ADR-0016](./adr/0016-formatted-text-as-sanitised-html.md)), a formatted renderer that supersedes TD-76's interim fix, the toolbar editor (`ControlType.RichText`) and the record-link picker, applied to every description field. See the spec's §11 for the full outcome.
- **Image uploads.** Shipped 2026-09-19 as [SPEC-020](./specs/020-record-images.md): one image per NPC, deity, magic item, treasure, faction and place — stripped and resized server-side, stored behind authenticated routes ([ADR-0017](./adr/0017-record-images.md)), shown on cards, as list thumbnails and, for NPCs and deities, beside their names in a place popover (map pins were revised away by the DM). Open: a sweep for orphaned uploads (ADR-0017). See the spec's §11.
- **✅ An about/credits view.** _(Noted 2026-10-02, unspecified; shipped 2026-10-12 without a spec, since its copy was all there was to specify.)_ `/dashboard/[system]/credits`, a tile in the sidebar and open to a player, shows the SRD 5.2.1 attribution statement that SPEC-031's two tables oblige ([`NOTICE.md`](../NOTICE.md), [`licensing.md`](./domain/licensing.md) §3). The text is the licence's own English in both catalogues, and `credits/page.test.tsx` holds it word for word equal to `NOTICE.md`'s. Other systems' notices are not here: they are owed on publication ([`licensing.md`](./domain/licensing.md) §7 rule 6), which SPEC-012 defers.
- **A design system.** _(Noted 2026-09-17, unspecified.)_ None exists today, and [`README.md`](../README.md) says so. What there is instead: Tailwind utilities written directly in markup (CLAUDE.md rule 8), about 120 distinct raw colour classes across six grey-ish families (`gray` alone is used ~460 times, next to `zinc`, `slate` and `stone`), `dark:` variants in 24 files with no theme behind them, and a handful of shared components (`BaseButton`, `Modal`, `PageTitle`, `ListPage`, `Spinner`, `Toaster`) that nothing documents as a set. A spec would decide: semantic tokens as Tailwind v4 `@theme` variables in `app/ui/global.css` (surface, text, border, accent, danger) replacing raw palette names; whether dark mode is a goal or the stray `dark:` classes go; which components are the sanctioned primitives, and where their variants are written down; and how to stop drift (a lint rule against raw palette classes, as TD-72 did for inline `style`). **Finding while noting this:** `tailwind.config.ts` is not loaded. Tailwind v4 only reads a JS config through an `@config` directive, and `global.css` has none, so its custom `blue` shades, the `shimmer` keyframes that `skeletons.tsx` animates with, and the `@tailwindcss/forms` plugin are all absent from the built CSS (checked 2026-09-17: no `@keyframes shimmer`, and `--color-blue-500` is v4's default). That is [TD-112](./TECH_DEBT.md), whichever way this entry goes, and it is not blocked on the spec. The 2026-09-17 design critique's other findings are TD-113–TD-121; TD-118 (public vs admin list styling) is one this spec would still settle. **TD-115 took the "stray classes go" branch (2026-09-17):** the app is light-only now, so this spec starts dark mode from zero rather than finishing a half-built one — see TD-115's Resolution for exactly what was removed. **Storybook landed 2026-11-05 ([ADR-0021](./adr/0021-storybook-for-ui-components.md)):** the shared components now have a catalogue with their variants, so a spec has somewhere to write down which ones are sanctioned. Its axe gate's first findings, four contrast failures, were TD-155, fixed the same day. **Specified 2026-12-08 as [SPEC-035](./specs/035-design-system.md)** (Agreed), with [ADR-0022](./adr/0022-semantic-colour-tokens-in-theme.md): the DM chose the "Pergamena e inchiostro" direction (parchment, ink, rubric red; Cinzel + EB Garamond) from three explored on a design canvas. **Shipped 2026-12-09** in eight slices (SPEC-035 §9, T1–T8): every page is on the tokens and the page ground is parchment. **Follow-up specified 2026-12-11 as [SPEC-037](./specs/037-navigation-and-page-structure.md)** (Agreed): a design critique of all 70 routes found the problems left are structural — the sidebar hid its own controls and a phone reached three sections — so the sidebar becomes a two-row top header (the DM's choice), and lists, forms and empty states follow. **Shipped 2026-12-11** (T1–T5). **The critique's remaining items are [SPEC-038](./specs/038-remaining-design-critique-fixes.md)** (drafted 2026-12-14, agreed 2026-12-15; T1, the 14px floor and its lint rule, shipped the same day, T2–T6 on 2026-12-16, so it is Shipped): a 14px text floor, the last native selects and file inputs, one compendium row, search rows with an excerpt, rarely used forms in dialogs, the accounts row menu, the overview's recent list and the map's place list. **Left out of it by the DM (2026-12-14): a campaign "Note" tab** — the mockup drew one, but a campaign has no notes field, so a DM-only formatted-text notes field is a feature for its own spec. That spec is [SPEC-039](./specs/039-session-and-campaign-notes.md) (agreed 2026-12-17).
- **A third locale.** Italian and English ship in Phase 2 (TD-21). The catalogue structure supports more, but the ~150 SRD game terms would need sourcing from that language's official rulebook, which is the real cost — not the plumbing.
- **Translating campaign content.** Rejected in [ADR-0006](./adr/0006-bilingual-ui.md): a DM writes their world once, in one language. Dual inputs on every form would guarantee the second language stays empty.
- **`searchAliases`.** One nullable string array per entity, so an English spell name finds an Italian record without any translation-column machinery. Cheap, useful, unscheduled — the honest answer to "I want to find Fireball". **Specced as [SPEC-041](./specs/041-search-aliases.md), 2026-12-17; agreed the same day** — a text column, one alias per line, on the sixteen searchable non-place domains. **Shipped 2026-12-17** (T1–T6). Aliases for places: [SPEC-043](./specs/043-place-search-aliases.md), agreed and shipped 2026-12-17 (SPEC-042 stays unused, see PWA below).
- ✅ **Lighthouse (Core Web Vitals) checks in CI.** _(Asked for by the maintainer 2026-10-15.)_ Nothing measures page performance today: the only "core-web-vitals" in the repo is `eslint-config-next/core-web-vitals`, a lint preset, and `ci.yml` has no Lighthouse step. **Specced as [SPEC-034](./specs/034-lighthouse-in-ci.md), 2026-10-15; agreed the same day** — `@lhci/cli` in its own job, against a production build, three pages, desktop preset, budgets ratcheted from the first CI baseline (§9). **Shipped 2026-12-16** ([ADR-0023](./adr/0023-lighthouse-ci-with-lhci.md)): the `lighthouse` job asserts LCP, CLS, TBT and the performance and best-practices scores on the median run, budgets in `lighthouserc.js`. Still to do by hand: make it a required check after ~10 green runs on `main`.

---

## Explicitly not planned

Recording these prevents rediscussing them:

- **Real-time collaboration.** Websockets, presence, conflict resolution — enormous complexity for a single-DM tool.
- **A full VTT.** Roll20 and Foundry exist. This is a campaign _bible_, not a virtual tabletop.
- **Tools for playing at the table — initiative tracker, dice roller, random generators.** _(Decided 2026-09-22.)_ The DM's framing: this app is a **builder of settings for roleplaying games**, and running a session is not what it is for. Turn order, hit points in a fight, condition tracking and rolled dice belong to the table, where the VTT point above already applies. `docs/specs/001-combat-tracker.md` and `docs/domain/5e-combat.md` were deleted in the same pass — both were stubs, so no research was lost. **The encounter builder stays**, by the DM's explicit exception: it is prep, not play. Do not re-propose the three dropped ones as small additions to it — the line is whether a feature is used while designing the world or while playing in it. **Exception, 2026-12-11:** the DM asked for a campaign current-day panel with a random weather generator ([SPEC-036](./specs/036-campaign-current-day.md)); like the encounter builder it is an explicit exception, not a reopening of the dice roller or the initiative tracker.
- **Public multi-tenant hosting.** Self-hosted by design; changing that brings GDPR, billing and abuse concerns that dwarf the app. **Partly retracted 2026-08-18** — the DM has explained that "self-hosted by design" recorded a constraint, not a preference: at the time there were no means to publish anywhere. The intent now is to put this app on a domain, and that is planned work (see "Publishing this app", below). **The rest of the entry stands:** one deployed instance for one DM's campaign is not multi-tenancy, and nothing here plans to host other people's campaigns.
- **PWA / offline use at the table.** _(Dropped by the DM 2026-12-17; was a Phase 5 idea.)_ The DM judged it not worth building at all, not merely deferred. A draft spec (closed PR #501, never merged) had found that offline could only be read-only, needs HTTPS for a service worker, and would cache DM-only pages on the device. The number SPEC-042 was not used. Do not re-propose it as a small addition to the publishing work.
- **A mobile app.** Responsive web is sufficient. _(See [ADR-0004](./adr/0004-server-actions-over-rest-api.md) on when an API layer would become justified.)_
- **AI-generated content in-app.** Tempting and easy to bolt on; adds a paid dependency and a moderation surface for a feature the target user (one DM, their own world) mostly does not want.

---

## What the DM actually asks for

**This list is not the phase order, and it is not meant to be.** The phases order
work by what the codebase needs; this records what the person using the app says
they miss, asked directly on **2026-08-10**. Where the two disagree, that is worth
knowing rather than smoothing over — a Phase 5 item the DM names unprompted is
better evidence of value than a Phase 3 item nobody has asked for.

Named, in the same breath:

- **Formatted text in descriptions.** Today a description is one block of plain
  text; formatting it means hand-writing HTML. Phase 5's "Rich text in
  descriptions", and the same work as **TD-76** — see that item for why the two
  should be scheduled together rather than one after the other.
- **Images.** NPC portraits, item illustrations, faction emblems. Phase 5's "Image
  uploads". The upload machinery already exists for maps (ADR-0008), so the cost
  is mostly deciding where images live and how they are served, not building a
  store. SPEC-006 §3 defers the faction emblem to its own spec for this reason.
- **Cross-entity search.** Phase 3, above.

### Asked for on 2026-08-18, in one batch — accounts, roles and party visibility

The DM walked the app and reported 29 things in one sitting. The bugs went to the
register (TD-81 – TD-93). What is left is six requests that arrived as six but are
**one system**, and building them in the order they were said would mean building
the same authorisation check three times:

1. **A DM role, distinct from a normal account** — only a DM reaches the edit
   pages and the mutations behind them (maps, spells, NPCs, factions, items); a
   normal account keeps the read pages it has today.
2. **Self-service DM sign-up** from the logged-out screen, with the DM activating
   the account by hand afterwards.
3. **An account-management page** for a logged-in DM.
4. **Password reset** from the logged-out screen.
5. **Party accounts** — the DM creates and manages an adventurer's account (name,
   email, password) for a group of players.
6. **Per-entity visibility to the party** — places, NPCs, deities, magic items and
   factions are each secret or public, toggled from the admin list rows (e.g.
   `/dashboard/admin/factions`).

**Specced as [SPEC-022](./specs/022-accounts-roles-and-party-visibility.md), 2026-09-22 (draft).** _2026-09-30: the DM answered its open questions — reset by hand, visibility inherited down the tree, and several groups, each a campaign's players. The last contradicts the draft's "one party", so the spec was rewritten the same day: a record is revealed to campaigns, not flagged for one party, and §5 now carries the read-path inventory. The DM answered its last two questions and agreed it the same day (one campaign at a time for a player; an NPC in a hidden place shown with its location unknown). A DM "view as campaign" preview is a non-goal there, cheap to add once the player filter exists._ **Done 2026-10-01** (T1–T9).

**✅ Several campaigns in one system — shipped 2026-10-14 as [SPEC-032](./specs/032-several-campaigns-in-one-system.md) (T1–T6).** _Raised as an open question for the DM, 2026-09-30:_ The campaign page showed one campaign per game system (`fetchCampaign` read the first, until SPEC-032 T2 replaced it with a list and `fetchCampaignById`; SPEC-013 left a second one to multi-campaign support). SPEC-022's groups are campaigns, so two tables playing the world under the same rules need the campaign page to hold several campaigns first. That is a spec of its own: a campaign list or switcher, and adventures and the calendar scoped to the chosen one. SPEC-022 does not wait for it. **Answered 2026-10-12: yes, several groups play the world under the same rules.** Specified as SPEC-032 (agreed the same day) and shipped: a list and a page per campaign, adventures and campaigns copied rather than shared, calendars kept apart, archiving instead of deletion.

**The order that actually works is 1 → (2, 3, 4 in any order) → 5 → 6.** Roles
first, because everything else is a rule about who may do what and there is
currently no "who". Party accounts before visibility, because "visible to the
party" has no meaning until a party exists.

**Three things worth knowing before any of this is scheduled:**

- **Item 6 is much larger than it looks, and is the reason this belongs in specs
  rather than in the debt register.** A visibility flag is one column and one
  toggle; _honouring_ it is every read path in the app — each domain's list and
  card, the map's markers, cross-entity search, the dashboard counts — filtering
  by who is asking. Those paths run through the metadata layer, which is
  string-keyed: a read path that forgets to filter keeps working and quietly
  leaks. `CLAUDE.md` records this exact failure mode from TD-19, where a missed
  string key turned into a filter that silently stopped filtering. This spec
  needs an explicit inventory of read paths as part of its acceptance criteria,
  not a general instruction to be careful.
- **Item 6 is also Phase 5's "player-facing read-only view", already on this
  roadmap, already annotated "requires the authorisation model that does not
  exist today."** That prediction is now the request. Treat the two as the same
  work rather than filing a second one.
- **Item 4 has no plumbing.** There is no mail transport in this repo — no
  `nodemailer`, no transactional-mail service, nothing in `package.json`. A
  password reset that emails a link means choosing and configuring one, on a
  self-hosted app whose whole deployment story is `docker-compose`. That choice
  is an ADR, and it is most of the cost of item 4. Worth asking the DM whether a
  reset performed by hand (they already activate accounts by hand, per item 2)
  is enough for now.

**One thing the role model must not sweep up:** temporary scratch markers on the
map (TD-86) are for players too, the DM was explicit. The natural default when
splitting DM from player is "the map is read-only for players", and that default
is wrong here. Whatever shape item 1 takes needs a place for actions that are
neither reads nor campaign edits.

Authentication itself is not from scratch: `next-auth` 5 and `bcrypt` are already
in use, `auth.ts`/`auth.config.ts` exist, and every mutation already checks a
session (`app/lib/auth/requireSession.ts`, TD-01). What changes is that the check
stops being "is anyone logged in" and becomes "is this person allowed" — and it
has to keep living in the Server Action and the route handler, never in the
component that renders the button.

### Decided on 2026-08-18 — the place popover, and making the map measurable

Two feature threads came out of the DM's second pass. Both are recorded here
rather than in the register because both change what the app does, not whether it
does it correctly.

**The place popover** — now drafted as [SPEC-016](./specs/016-place-popover.md)
(2026-08-20), awaiting agreement. Clicking a place opens a popover carrying its description
and its actions: "rimuovi definitivamente" and "sposta nei luoghi non
posizionati"; the list of NPCs and deities currently at that place, each with an
X that returns it to the unattached pool; and a control to attach an entity here.

This one surface answers four separate reports — attaching an entity from the
place instead of the map's right-click menu, seeing what lives somewhere,
un-placing without deleting, and the "create la Taverna del Gallo Robin in
Skreebars, then link a character to it" workflow. **It is also the precondition
for TD-93's placement invariant**: blocking a second placement is only reasonable
once un-placing is one click away, and for TD-96, which removes the right-click
entry this popover replaces.

Worth the spec template specifically for its edge cases: what "rimuovi
definitivamente" does to a place that has children (SPEC-010 already decided
reparenting for deletion — this must match it, not invent a second rule), and
what an entity's X means when the entity is attached to a landmark POI rather
than to the zone itself (SPEC-008 T8's two cases).

> **Shipped 2026-08-27 — the popover is built, and it closed the two items it was
> blocking.** [SPEC-016](./specs/016-place-popover.md) landed T1–T10 (agreed
> 2026-08-21, so the "awaiting agreement" above is history): clicking a place —
> zone or landmark — opens the popover instead of descending, and "Apri mappa" is
> where descent lives now. It carries the description, who is at that place with
> an X per row, an attach control pre-filled with the clicked place, and the two
> destructive actions ("sposta nei luoghi non posizionati" un-places without
> deleting; "rimuovi definitivamente" reuses SPEC-010's confirmation flow
> unchanged). **TD-85** and **TD-96** are closed with it — the landmark variant is
> the entry point POI edit/delete never had, and the right-click "Collega un
> personaggio esistente" entry is gone now that its replacement exists. **TD-93's
> placement invariant is unblocked** and stays open: un-placing is one click away,
> which was the precondition for refusing a second placement. The spec's §11
> carries the outcome, including one thing the work uncovered rather than caused —
> **TD-101**, a marker drag that never fires `dragend`, hidden until T7 removed the
> native popup its e2e spec was reading vacuously.

**Making the map measurable** — three requests that are one feature, in
dependency order:

1. **A scale per map** ("50 pixel = 4.5 km"), set from the map's own edit menu.
   This is the missing piece: the maps are `CRS.Simple`, so the app knows pixel
   distances and nothing else. A stored scale is what turns those into leagues.
   It is a new field on the place alongside `mapBounds`, so it lands naturally
   with **TD-81**, which is already going to touch how a map is framed.
2. **A working measurement tool** on top of it — **TD-94** is the bug (haversine
   metres on a pixel map), but the DM also proposed the interaction: click to
   start, the track draws in red while the mouse moves, a second click ends it
   and drops a marker with the distance. Adopt that; it is clearer than the
   current panel-driven flow.
3. **A grid overlay toggle** next to zoom in / zoom out, so distances can be
   eyeballed without measuring at all. Cheap once the scale exists, and close to
   useless before it — a grid whose squares mean nothing is decoration.

Do them in that order. Each is small; built in the wrong order, the first two are
guesses.

> **Superseded 2026-08-18 — item 1's free-form scale is replaced by a grid model.**
> The DM's own design, given the same day: a map is configured with **how many
> squares across its width** (the height derived from the image's aspect ratio)
> plus one of **four named scales** — dungeon/tactical 1,5 m, provincial 1,5 km,
> regional 9 km, continental 90 km per square. Not "50 pixel = 4.5 km" typed by
> hand. Better on three counts: the DM already thinks in squares, four named
> scales cannot be mistyped the way a pixel ratio can, and a visible grid is
> self-checking in a way a stored ratio is not. Items 2 and 3 stand as written and
> their dependency order still holds. The whole thread is now
> [SPEC-015](./specs/015-map-grid-and-scale.md); the original text above is kept
> deliberately, as the reasoning it replaced.

> **Shipped 2026-08-20 — the whole thread is done.** SPEC-015 landed T1–T8: the
> grid model and its configuration panel behind the map's edit control, the
> overlay + legend toggled beside zoom in/out (item 3), and measurement rebuilt
> click–track–click on the grid (item 2, closing TD-94 — its write-up moved to
> the archive). The spec's §11 carries the outcome notes, including what was
> deliberately not built (no grid-removal flow yet, noted in PR #206).

### Reversed on 2026-08-18 — area footprints become polygons

**SPEC-009 shipped rectangles only, and said to revisit "only if rectangles prove
genuinely unusable in practice." They have.** **Specced as
[SPEC-024](./specs/024-polygon-area-footprints.md), 2026-09-22; agreed and ✅ shipped 2026-09-30** — drawing, every check, vertex editing and a movable label point. The DM's evidence, drawing the real
campaign map: on the root map the material plane is the upper part of a
hemisphere, and any rectangle over it takes in ground that is not the material
plane; one level down, Kang's realm cannot be boxed without also claiming a piece
of the dwarven kingdom and a piece of Quel'Thalas. The damage is deferred rather
than immediate — it surfaces when those neighbours get their own maps and their
borders contradict the boxes already drawn.

**Why this outranks a normal feature request:** SPEC-009's whole point was that
"containment becomes spatially true." A rectangle that covers a neighbour's
ground makes it spatially _false_, so the current shape does not merely look
wrong, it breaks the guarantee the rest of the map model is built on — including
the refusal rules that stop pins and areas from sharing ground.

**Sized L, and the cost is concentrated in three predicates** that are currently
trivial arithmetic in `app/modules/maps/lib/utils/footprint.ts`:

- **Containment** goes from point-in-rectangle to point-in-polygon. Routine.
- **The derived centre** goes from a midpoint to a centroid — and a concave
  polygon's centroid can fall _outside_ the polygon, which would put a
  horseshoe-shaped region's pin in the empty middle. SPEC-009 writes that centre
  into `lat`/`lng` at creation so every existing consumer keeps working, so this
  needs a real answer (pole of inaccessibility, or an author-placed label point),
  not a formula picked for being short.
- **Overlap** goes from comparing two intervals to polygon-polygon intersection.
  This is the expensive one, and it is load-bearing: "an area may not overlap a
  sibling" is what makes the model coherent.

Plus drawing (drag-to-draw becomes click-per-vertex with a closing gesture, undo
of the last vertex, and a minimum-vertex rule where SPEC-009 had a minimum-size
one), clamping to the map's bounds, and SPEC-009 T5's move/resize editing, which
re-runs both checks on every edit and is where a naive polygon implementation
will hurt most.

**Decide in the spec, not before:** whether to take on a geometry library
(polygon intersection written by hand is a classic source of subtle, data-
dependent bugs) and whether existing rectangles migrate as four-point polygons —
they should, which makes the change additive rather than a break.

### Publishing this app — asked for on 2026-08-18, to be planned

The DM intends to put this app on a domain rather than run it locally. Recorded
as work, not as a wish: [`docs/SETUP.md`](./SETUP.md) (`README.md`'s quickstart
until 2026-10-15) and `docker-compose.yaml` are the whole deployment story today,
and every doc that says "self-hosted" means "on the DM's machine".

**Now specified: [SPEC-012](./specs/012-publishing-and-internet-exposure.md)** — _deferred by the DM on 2026-09-30 ("not now"); on 2026-12-16 the DM chose their existing OVH VPS as the host and tied publication to a working MVP (SPEC-012 §9)_ —
written 2026-08-18 at the DM's request, carrying a ten-finding security audit
verified against the repo, a recommended stack with costs, and the ordering that
makes roles a prerequisite of publication rather than a follow-up.

**Not started, and deliberately not started before the decisions in that spec are made.**
The DM asked to be walked through what to buy when the time comes; this entry
exists so that conversation begins from a written list rather than from scratch.

**The one architectural fact that constrains the hosting choice, and it is easy to
miss:** [ADR-0008](./adr/0008-map-image-storage.md) stores uploaded map images on
a **local filesystem volume** at `UPLOAD_DIR`, served through an authenticated
route. That rules out any platform with an ephemeral filesystem — on Vercel and
most PaaS free tiers, uploaded maps would vanish on the next deploy, silently,
with the database still holding rows that point at them. Publishing therefore
means either a host with a persistent volume (a small VPS running the existing
`docker-compose`) or revisiting ADR-0008 for object storage. **That is a real
decision with a real cost either way, and it should be made before anything is
bought.**

What the planning conversation has to cover, roughly in order:

- **Where it runs.** VPS with persistent disk versus a PaaS plus object storage —
  see above. This choice drives everything below.
- **The domain**, and TLS (certificates are free; the renewal has to be automatic
  or it becomes a yearly outage).
- **The database.** The `docker-compose` Postgres is a development convenience.
  Deployed, it needs backups that are actually restored at least once, because an
  untested backup is not a backup — this campaign is years of the DM's writing.
- **Secrets.** `.env` is gitignored and must stay out of the image; the host needs
  its own secret mechanism.
- **What being reachable from the internet changes.** Today the app's only
  exposure is the DM's own network. Published, it inherits everything that
  implies — which is also what makes the account work below non-optional rather
  than a convenience.

**Three items already on this roadmap stop being optional the day this ships**,
and this is the reason to plan them together rather than in the order they were
asked for:

- **Roles and authorisation** (the accounts block above). Every logged-in user
  can currently edit everything.
- **ADR-0008's access check.** It equates "authenticated" with "the DM" — see the
  note in that ADR.
- **Self-service sign-up** (item 2 of the accounts block). On a machine reachable
  only from the DM's own network, an open registration form is a convenience.
  On a public domain it is a way for anyone who finds the URL to create accounts,
  even with manual activation behind it. **The DM confirmed on 2026-08-18 that
  public is the intent**, so the sign-up form has to ship with rate limiting and
  a deliberate answer to "who may even see this page", not as a plain form.

Write an ADR when the hosting shape is chosen. The choice determines whether
ADR-0008 survives, which is exactly the kind of consequence an ADR exists to
record.

### Also asked for on 2026-08-18, and much smaller

- **A breadcrumb trail in the geography header** — `Piani di Esistenza / Piano
Materiale / Regno di Kang / Skreebars` instead of the bare current title.
  **Note what this does and does not reverse.** SPEC-004 §2 already named
  breadcrumbs as part of the goal ("breadcrumbs show the path back to the
  universe"); it was M7's MVP scoping that cut them, and `GeographyExplorer`
  keeps a navigation _stack_ rather than a fetched ancestor chain for that
  reason. The stack already holds exactly the titles a breadcrumb needs, so the
  change is small — and it restores the spec's stated intent rather than
  overturning it, a narrower move than SPEC-009's rectangles needed.
- **Magic-item filters as dropdowns.** Replace the `SelectButtonery` for rarity
  and type with two dropdowns, same height as today's buttons, both on one row.
  A contained UI change to one domain's filter bar.
- **Create a place, then attach entities to it.** **✅ Shipped as [SPEC-026](./specs/026-create-a-place-without-leaving-the-flow.md), 2026-09-30** (specced 2026-09-22, agreed the same day it shipped). The DM's example: create "la
  Taverna del Gallo Robin" inside Skreebars, and link a character there — rather
  than attaching an NPC or deity straight from the map's right-click menu. This
  is the model SPEC-008 T8 already chose (an entity has no coordinates of its
  own; it lives at a place), so the gap is workflow, not data: creating the
  intermediate place has to be quick, and an entity attached to a place has to be
  visible from that place. Relates to TD-85, which is what currently makes the
  place-creation flow hard to reach at all.

**The breadcrumb trail and the magic-item dropdowns stay here deliberately, with
no spec** _(decided 2026-09-22)._ Each is a single contained change to one
component with no product question left in it — the breadcrumb restores what
SPEC-004 §2 already intended, the dropdowns swap one control for another — so a
spec would cost more than the work and add a file to keep in sync. They become
ordinary changes when they reach the top: write the test, make the change.

None of these displaces SPEC-006 and SPEC-007, both shipped 2026-08-10. They are
recorded here so the question "what should Phase 4 actually contain?" has evidence
behind it when it comes up, instead of being answered from the 2026-07-22 list
alone.

### Asked for on 2026-08-30, while testing the map

- **One pool of unplaced places, shared by every map — and with it, moving a
  place from one map to another.** Today "Posiziona luogo" offers only the
  direct children of the map you are standing on (`useUnplacedChildren(parentId)`),
  so a place parked under the wrong parent is stuck there: nothing in the app
  re-parents anything. The DM's framing is that this makes the per-map pool not
  merely inconsistent but a cage, and that the single pool _is_ how the missing
  capability gets delivered — picking a pooled place while viewing map X would
  write `parentId = X` alongside its coordinates.
  **This is spec work, and an ADR, not a debt item.** Four things follow from
  it that a filter change does not touch:
  1. **Re-parenting.** `updateZonePosition` writes `lat`/`lng` only; placing
     from a global pool has to write the tree edge too.
  2. **Cycles.** Placing an ancestor onto a descendant's map breaks the tree —
     "Terra" dropped inside "Regno di Kang", which is under Terra. Needs an
     explicit refusal with a descendant check; no such invariant exists today.
  3. **ADR-0010's entity invariant.** A landmark changing maps changes
     `poi.zoneId`, and `npc`/`deities` rows pointing at that landmark carry a
     `zoneId` that must follow it — the same agreement `deletePlace` maintains
     across seven writes in one transaction. Not a single `update`.
  4. **Scale.** The dropdown is an unstyled list of buttons in a context menu.
     The DM's own database has 41 unplaced places; a global pool puts all of
     them on every map.
     `parentId` on an unplaced row becomes a value nothing reads until the row is
     placed again — probably acceptable without a migration, since `poi.zoneId` is
     `NOT NULL` and making it nullable would be a schema change for no gain, but
     it is a choice that belongs in writing. Related: TD-103, which stopped the
     entry from lying about availability but deliberately did not decide what the
     pool should contain.

  > **Shipped 2026-09-09 as [SPEC-017](./specs/017-one-unplaced-pool.md)**,
  > twelve tasks across #241–#256. The pool is one list on every map, and
  > picking from it writes the tree edge alongside the coordinates — so a
  > place parked under the wrong parent is no longer stuck there. All four
  > consequences listed above were dealt with: re-parenting is what a placement now
  > does ([ADR-0012](./adr/0012-placement-writes-the-tree-edge.md)), a cycle
  > is refused by a shared check and the offending rows are never offered,
  > a moved landmark carries its entities' `zoneId` with it in one
  > transaction, and the picker grew groups, provenance per row, a filter and
  > a scroll cap for the 41. `parentId` on an unplaced row did stay as it
  > was, with no migration — it is provenance now, and the picker is the one
  > place that reads it. **Two things the drafting had not predicted:**
  > `updatePoi` could already write `poi.zoneId` without maintaining
  > ADR-0010's invariant (closed), and TD-108 came out of the same family of
  > bug in `PlacePopover` (filed, not fixed).
  >
  > _The note this replaces, kept for the reasoning it carries:_

  **Specced as [SPEC-017](./specs/017-one-unplaced-pool.md), drafted
  2026-09-04 and agreed 2026-09-05.** It needs no schema change — the four consequences above
  are all write-path work — and it carries
  [ADR-0012](./adr/0012-placement-writes-the-tree-edge.md) as a prerequisite,
  since "placing a place writes the tree edge" changes what a placement is.
  Two things the drafting surfaced: a landmark has no un-place at all, so the
  pool has no entrance for one (the spec builds it, T10, rather than assuming
  it away), and `countUnpositionedPlaces` counts `zone` rows only while the
  picker has offered unplaced landmarks since the `zone`/`poi` split — a live
  undercount that one pool would make visible.

- **✅ Deleting a place asks which kind of delete it is — [SPEC-023](./specs/023-one-question-when-deleting-a-place.md), shipped 2026-09-24.**
  The two popover entries (SPEC-016 T5's "Sposta nei luoghi non posizionati" and
  T6's "Rimuovi definitivamente") are one "Rimuovi" opening a dialog that names
  both outcomes, states what each one costs, and confirms neither until one is
  picked. A landmark gets the same question, which is also where TD-140's bare
  confirmation went. **The cascade was weighed and rejected** by the DM on
  2026-09-24: "elimina definitivamente" keeps meaning SPEC-010 rule 2 — children
  move up to the grandparent and lose their position — because that leaves a
  recovery path where a recursive delete leaves none. Do not re-propose it as a
  fix; §5 of the spec carries the reasoning, and a cascade would be a new spec.
  _(`DeletePlaceButton` is `RemovePlaceDialog` since this spec; grep for the old
  name and you will find nothing.)_ _(Found on the way: TD-147, closed
  2026-09-30: a deleted landmark's characters stay in its enclosing place.)_
  **Follow-up, built 2026-09-30:** the landmark dialog now states how many
  characters stay in the enclosing place, as the place dialog states its counts.
  The DM kept it out of TD-147's fix and it landed as its own change the same
  day (SPEC-023 §5's second dated note).
- **Landmark parity in the popover — closed, both halves, and this note is kept
  only so the gap is not re-filed.** Verified 2026-09-22: `PlacePopover` renders
  a landmark its own `unplace` entry beside `deleteLandmark`, and TD-140 gave
  that delete a confirmation. The text below described the state on 2026-08-30.
  What was left of the request was wording, not capability, and SPEC-023 closed
  that on 2026-09-24: both entries are now one question, for a landmark as for a
  place.
  _Original note:_ "A landmark's delete has no confirmation at all
  (`usePOIManager.deletePOI`, SPEC-016 T7), and there is no landmark equivalent
  of 'Sposta nei luoghi non posizionati' — which is why TD-102's refusal message
  had to stop short of naming a recovery path."
- **Typed coordinates for a new place** — **specced as [SPEC-025](./specs/025-typed-coordinates.md), 2026-09-22 (draft).** _(From TD-133, 2026-09-17.)_ The keyboard can now open "Aggiungi luogo" at the map's centre (Shift+F10 / ContextMenu), but the POI panel still offers no way to type a position; a spec should decide the input (lat/lng, grid cell, or "centre of the view") and how it relates to containment (SPEC-009 T4).

### Asked for on 2026-09-11 — the same world under other rule sets

The DM wants to play the setting under Daggerheart, and possibly Pathfinder 2e,
as well as 5e, and to author original Daggerheart-compatible elements. **Specified
as [SPEC-018](./specs/018-game-systems.md), agreed the same day; the mechanism is
[ADR-0013](./adr/0013-game-systems.md).** The world layer
(geography, NPCs, deities, factions) stays shared; each system gets its own game
layer. A fork was weighed the same day and rejected — see `CLAUDE.md`'s
decisions. The spec's reading of the Daggerheart licence (DPCGL 2.0) binds every
slice: the public repository holds rules structure, never rules content.

**First slice shipped 2026-09-19 as [SPEC-021](./specs/021-daggerheart-domains-and-classes.md):**
domains, domain cards, classes and subclasses under `daggerheart`, with a class
page and search. Next per SPEC-018 §10: T5 (ancestries, communities), T6
(adversaries, environments), T7 (weapons, armor, loot), T8 (campaign
management) — each a slice spec of its own. Characters were left out of
SPEC-021 by decision and need their own spec.
_2026-09-30: the four slice specs are drafted for the DM's review —
[SPEC-027](./specs/027-daggerheart-ancestries-and-communities.md),
[SPEC-028](./specs/028-daggerheart-adversaries-and-environments.md),
[SPEC-029](./specs/029-daggerheart-weapons-armor-and-loot.md),
[SPEC-030](./specs/030-daggerheart-campaign-management.md). SPEC-030 carries
the decision SPEC-018 reserved for T8: whether Battle Points are computed. All four were agreed the same day, and Battle Points are computed.
SPEC-027, SPEC-028, SPEC-029 and SPEC-030 shipped 2026-10-01, closing SPEC-018's slices; characters and PF2 remain._

---

## How to pick what is next

1. Anything in Phase 1 outranks everything else.
2. Within a phase, follow the order given — the sequencing is deliberate.
3. Feature ideas get logged here, not built. When one reaches the top, write the spec first.
4. If a bug is found during hardening, fix it with a regression test rather than filing it. That is the point of the phase.

### Phases close; they do not stay closed, and that is fine

**Phases 1 and 2 are complete, and the project is in Phase 3.** That does not mean no Phase-1 or Phase-2 work will ever be filed again, and finding some is not evidence that a phase was closed prematurely.

The evidence is in the register. Every item from TD-61 onward was found while building Phase 3 features, and several are plainly Phase-2-flavoured quality work: TD-61 (missing validation on option-backed fields), TD-62 (hardcoded English strings that TD-21's bilingual pass missed), TD-64 (a lint rule violation), TD-72 (inline styles where the project's rule is Tailwind). They are filed under Phase 3 because that is **when they were found**, not because they belong to Phase 3's goal.

The distinction that matters:

- **A phase's exit criteria are a one-time gate**, checked against the codebase as it was when the phase closed. Phase 2's were met on 2026-08-04 when coverage crossed 70%. That fact does not expire.
- **The standards a phase established are permanent.** Zero `any`, everything validated at the boundary, no hardcoded UI strings, coverage that does not drop — these are now `CLAUDE.md`'s Definition of Done, enforced per change. New work meets them as it lands.
- **So a "Phase 2 item" found today is not a reopened phase.** It is a Definition-of-Done violation in new code, or an older gap the phase's sweep genuinely missed. Fix it under its own TD number and keep going; do not reopen the phase, and do not treat the roadmap's phase boundaries as something to re-litigate.

Do not, therefore, go looking for Phase-2 work to "finish the phase" before starting Phase 3 items. The phase is finished. What remains is the ordinary discipline of not regressing it.
