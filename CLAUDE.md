# CLAUDE.md

Guidance for AI agents (Claude Code, Cowork) working in this repository. Read this before making any change.

---

## Project

**Campaign Settings** — a self-hosted Next.js app for managing a D&D 5e homebrew campaign setting: spells, magic items, NPCs, deities, and an interactive world map.

Current phase: **Phase 4 — most of it shipped (SPEC-013 through SPEC-017, SPEC-021, SPEC-031); Phase 5 started early with SPEC-019 and SPEC-020** (see `docs/ROADMAP.md`). Phase 4 is session _preparation_: the play-time tools were dropped on 2026-09-22. Phases 1 and 2 (correctness, then quality) are complete, and the standards they established are permanent: correctness, tests and code quality still take priority over new features — not to impress a reader, but because a correct, well-documented, low-drift base is what keeps this project cheap to pick back up, for the maintainer and for whichever agent opens it next.

**Feature work now happens, but only through a spec.** Do not add a feature unless it is explicitly asked for or already specified in `docs/specs/` — if you spot one worth building, note it in `docs/ROADMAP.md` instead.

Read [`docs/PROJECT_STATE.md`](./docs/PROJECT_STATE.md) and [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) before your first substantial change in a session.

**How to work here** — narrow test runs, output discipline, git and CI habits, handoffs between sessions — is in [`docs/AGENT_WORKFLOW.md`](./docs/AGENT_WORKFLOW.md), imported here so local and cloud sessions both load it:

@docs/AGENT_WORKFLOW.md

---

## Language conventions

**Reached, both halves** — all code is in English (TD-19/TD-33), and the UI ships bilingual from `messages/{it,en}.json` (TD-21). See [ADR-0005](./docs/adr/0005-english-identifiers.md) and [ADR-0006](./docs/adr/0006-bilingual-ui.md).

| Context                                                            | Language                                                                                         |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| All identifiers: variables, functions, types, enums, Prisma fields | **English** — `name`, `description`, `rarity`, `npc`, `fetchFilteredSpells`                      |
| UI copy shown to the user                                          | **Italian + English**, from message catalogues — see [ADR-0006](./docs/adr/0006-bilingual-ui.md) |
| Campaign content in the database                                   | **Whatever the DM wrote.** Never translated, never dual-columned.                                |
| Postgres column names                                              | **Italian for now** — decoupled from code via Prisma `@map`; renamed later if ever               |
| Comments, docs, commit messages, PR descriptions                   | **English**                                                                                      |

**The rename happened — TD-19 landed 2026-07-30.** Domain fields and enums are English (`name`, `description`, `level`, `circle`, `npc`); Postgres columns stayed Italian and are decoupled by Prisma `@map` (`name String @map("nome")`). So `psql` and raw SQL still show `nome`, `descrizione`, `livello`, and that is expected, not drift.

**The 16 identifiers TD-19 missed were finished by TD-33** — `Circolo` → `Circle`, `Luogo`, `Tarocco`, `fazioni`, `allineamenti`, `FazioneItem` and the rest. Nothing Italian remains in the identifier layer. If you find one, it is a genuine miss, not an exception: rename it, and land it as its own pure-rename commit rather than mixed into a behaviour change.

Rules that still hold:

- **New code uses English identifiers.** Never invent a new Italian one.
- Never put Italian in technical identifiers, comments or documentation.
- **The metadata layer is still string-keyed in places, and the compiler will not catch what you miss.** `getQuery.ts` hardcodes the free-text-search and default-sort field as a literal; that exact line was one of TD-19's two near-misses, caught only by the test suite going red. A missed key becomes a filter that silently stops filtering, which no type error announces.
- **Do not add new hardcoded UI strings.** The catalogues exist (`messages/it.json`, `messages/en.json`) and the app ships bilingual, so new user-facing copy goes in **both** of them and is read through `next-intl` — never written into JSX. A key added to one locale and not the other fails CI's key-set check. Resolve keys at the render boundary, per [ADR-0007](./docs/adr/0007-message-key-resolution-boundary.md).

---

## Commands

```bash
pnpm dev                # dev server (Turbopack)
pnpm build              # production build
pnpm typecheck          # next typegen && tsc on tsconfig.typecheck.json — MUST pass
pnpm lint               # eslint .              — MUST pass
pnpm check:dupes        # jscpd duplicated-line threshold   — MUST pass
pnpm check:unused       # knip on the UI, max-issues ratchet — MUST pass
pnpm test               # vitest run --project unit       — MUST pass
pnpm test:watch         # vitest --project unit
pnpm test:coverage      # vitest run --project unit --coverage
pnpm test:storybook     # every story as a browser test   — MUST pass
pnpm storybook          # Storybook on :6006 (ADR-0021)
pnpm format:check       # prettier --check .    — MUST pass
pnpm test:e2e           # playwright test       — MUST pass
pnpm test:e2e:ui        # playwright test --ui
pnpm lighthouse         # Lighthouse budgets against a running production build (SPEC-034)
pnpm db:seed            # prisma db seed
pnpm db:studio          # prisma studio
docker-compose up       # Postgres on :5432
```

> Every script here is live. If a command fails because it is missing, say so rather than working around it.
>
> `test:e2e` starts its own dev server against `.env.test`'s `DATABASE_URL`, never `.env`'s — the CRUD specs create and delete real rows, and `playwright.config.ts` refuses to start if `.env.test` is missing or matches `.env` (TD-65; see `docs/TESTING.md` §E2E for setup). It runs serially on one worker, so prefer a single spec while iterating: `pnpm test:e2e e2e/<name>.spec.ts --project=chromium` (`auth.spec.ts` runs under the `unauthenticated` project instead).

---

## Architecture in one screen

- **Next.js App Router.** Server Components read from Postgres via Prisma. Server Actions write. No REST layer for domain data; the route handlers are one DELETE endpoint per domain (ten today, 5e and Daggerheart together), two read-only country/GeoJSON endpoints, two for map images — an authenticated `GET` that streams an uploaded map and the upload endpoint itself ([ADR-0008](./docs/adr/0008-map-image-storage.md)) — three for record images: the upload, a read by key and a read by id ([ADR-0017](./docs/adr/0017-record-images.md)), a DM-only Markdown export of a list or one record (`GET /api/export/[pageType]`, [SPEC-033](./docs/specs/033-export.md)), the DM-only zip of the whole setting (`GET /api/export`, ADR-0024), and the import of one (`POST /api/import`). Counts rot: `find app/api -name route.ts` is the current list, and the only one to trust.
- **The metadata layer is the core abstraction.** Each field is declared once in `app/lib/config/<domain>/<domain>Meta.ts` as a `PageMeta`, composed into `pageMetaFields.ts` and ordered per page in `pagesConfig.ts`. That single declaration drives form rendering, list columns, filters and Prisma query construction. **Never bypass it** by hardcoding a field in a component — extend the metadata instead.
  **One exception, recorded in [ADR-0011](./docs/adr/0011-inline-collections-outside-the-metadata-layer.md):** an ordered collection of _rows_ edited inline inside a parent's page — SPEC-013's scenes, creatures and loot — stays outside the layer, as dedicated components under `app/features/<domain>/`. The test is whether the thing has a list page and header filters of its own: if it does, it is a domain and belongs in the metadata layer; if it exists only within a parent's page, it does not. Either way **every scalar field still declares its `PageMeta`** — the bespoke editor consumes that validator and label key rather than restating them. Read the ADR before concluding your case is the exception; anything that fits the layer and is hand-written anyway is still the regression this rule exists to prevent.
- **One concept per file** in `app/lib/definitions/` (enums, interfaces, types) and `app/lib/data/` (one function per file). Follow this.
- **`app/modules/maps/` is the quality bar.** Self-contained, typed, with an error boundary and defensive hooks. When refactoring elsewhere, aim for that structure.

---

## Non-negotiable rules

1. **Every mutation checks auth.** Every Server Action and every route handler that writes must verify a session first, and since SPEC-022 T1 its role: `requireDm()` / `requireApiDm()` ([ADR-0020](./docs/adr/0020-roles-in-the-session-and-four-guards.md)). (See TD-01.) **The one exception is `requestDmAccount`** (SPEC-022 T4), the logged-out DM sign-up: whoever signs up has no session by definition. It creates only an _inactive_ `dm` that can do nothing until an active DM activates it, it takes neither role nor `active` from the client, and it answers a taken email like a free one. Do not model another unauthenticated write on it.
2. **Every mutation validates input.** Use the Zod `validator` already declared in the field's `PageMeta`. Never pass client data into `prisma.x.create({ data })` unvalidated. (See TD-02.)
3. **No new `any`.** The count is **zero**, and `no-explicit-any` is an `error` as of TD-08 step 4 (2026-07-27) — the linter enforces this rule now rather than trusting you to. If you genuinely cannot type something, use `unknown` and narrow at the point of use; a single documented assertion beats an `any` that silently disables checking on everything it touches.
4. **`app/features/records/forms/` holds only generic form machinery** — `EntityForm.tsx`, `FormErrorSummary.tsx`, `inputs/` and `RecordFormHandlers` (it was `app/ui/forms/` until SPEC-044 T20). Domain forms live in their domain's folder. Do not add a domain form to `app/features/records/forms/` — that is how the duplicate `PngForm` / `SpellForm` pair got there in the first place. (`EntityForm` is the generic shell TD-09 extracted; the per-domain field _layout_ stays in the domain's folder, deliberately, because encoding a field arrangement as configuration would move CSS into data.)
   **Since SPEC-044 ([ADR-0030](./docs/adr/0030-components-by-family-features-by-domain.md), [SPEC-044](./docs/specs/044-ui-kit-and-features.md)):** `app/ui/` is gone, split into `app/components/<family>/` — UI that knows no domain, which may not import `app/features/`, server modules or Server Actions — and `app/features/<domain>/`. The rule above carries over: controls go in `app/components/forms/`, the metadata-driven form machinery in `app/features/records/forms/`, a domain's field layout in `app/features/<domain>/`. New components go into these folders.
5. **Never commit `.env`,** and never print secrets in output.
6. **Do not run destructive database commands** (`prisma migrate reset`, `db push --force-reset`, `DROP`) without explicit confirmation in the conversation.
7. **Do not upgrade `next` / `react` / `prisma` major versions** as a side effect of another task.
8. **Styling is Tailwind utility classes, never inline `style`.** This applies even outside JSX: `app/modules/maps/**`'s Leaflet layers build marker/popup content as raw HTML strings (`L.divIcon`'s `html`, `marker.bindPopup(...)`), not JSX — but Tailwind v4 detects sources automatically (there is no `content` glob to configure — `tailwind.config.ts` is gone as of TD-112; see `app/styles/global.css`'s `@theme`/`@plugin` for the tokens it used to hold), and its scanner matches class-name-shaped strings in any file it reads, regardless of whether they sit inside a `className` attribute or a template literal. Use `class="w-8 h-8 bg-purple-600 rounded-full ..."` there, arbitrary values (`border-[3px]`, `shadow-[0_3px_8px_rgba(0,0,0,0.3)]`) where the default scale doesn't have an exact match — never `style="width: 32px; ..."`. Found 2026-08-07 in `useLinkedEntityMarkers.ts` (TD-70) and fixed before merge; flagged by the maintainer as a rule that was true all along but never written down.
   **Exception, added 2026-09-17 (TD-132):** a value that only exists at runtime — a screen coordinate, not a design token — has no Tailwind class to move to. `PlacePopover.tsx`'s `style={{ left: screenPosition.x, top: screenPosition.y }}` positions the popover at the cursor's click point; there is no finite set of classes that could express an arbitrary cursor position. This is narrow: it covers a genuine runtime position (or size — see `Spinner.tsx`'s percentage-based rewrite for a case that turned out _not_ to need the exception), not a value that's merely inconvenient to express as a class.

---

## Decisions and rejected approaches

Git history records what was done. **Nothing records what was deliberately not done** — so without this list an agent will confidently re-propose an option that was already weighed and rejected, complete with a fresh rationale. That is the single most repetitive failure mode in this project, and this section exists to prevent it.

**Add an entry when** a suggestion is rejected, an approach is chosen over an obvious alternative, or an instruction written in `docs/` turns out to be wrong. Two lines each. A genuinely architectural decision goes in an ADR and is only linked from here. Keep this list short enough to be read every session — if it passes ~15 entries, prune the ones the code now makes obvious.

- **2026-07-22 — Unused is not dead: ask before deleting.** Some unused code is scaffolding for features not yet built. `app/modules/maps/components/map/` is a vendored library (taken from a GitHub project) and stays as inventory even where nothing in the app imports it. Do not remove an unused component on the strength of "nothing references it" — distinguish _dead_ (tutorial leftover, superseded duplicate) from _unwired_ (waiting to be used), and when unsure, ask. (`BaseButton.buttonState` was such an unwired-but-planned prop; it was implemented on 2026-07-25 — loading / active / disabled / default — and drove the button until SPEC-044 T9 replaced `BaseButton` with `app/components/buttons/Button`, so it is no longer an example of this.) **Narrowed 2026-08-04 (TD-46):** this no longer covers `WorldMap.tsx` itself — its country-search subsystem (`selectedCountry`, `MapDetailsPanel`, `useMapTileProvider`, the commented-out `MapSearchBar`/`MapTopBar` JSX) was genuinely dead, not unwired-and-waiting: nothing could ever trigger it, since the only entry point was the commented-out search bar. Removed in that cleanup. `WorldMap.tsx` now only imports what it actually renders; re-add country search as a deliberate feature, wired end to end, rather than restoring the old dead scaffolding.
- **2026-07-22 — `Circle.ts` stays, though nothing imports it.** The 23 thematic magic circles are the surviving half of the setting's original design; spells are now grouped by D&D 5e subclasses instead, and the DM intends to revisit the idea. Not dead code — do not delete it in a cleanup pass. _(Was `Circolo.ts` until TD-33 renamed it on 2026-07-30; this entry still said the old name until 2026-08-08, so an agent grepping for `Circolo.ts` found nothing and could reasonably have concluded the file was already gone.)_
- **2026-07-22 — `circolo` holds subclass ids and is labelled "Sottoclassi".** The concept converged: the column keeps its old name (renaming it is TD-19 plus a migration) while the UI says what it actually contains. The duplicate `sottoclassi` field was removed from the code — it was never populated, and its column is dropped with TD-11.
- **2026-07-22 — No AI session log in this repo.** A sibling project (`local-social-network`) keeps a `docs/ai-log/` of per-session logs; this project deliberately does not. The durable half of that format — decisions and rejections — lives in this section instead, where it is actually read. Do not propose adding one.
- **2026-07-22 — `DescriptionItem.value` is `ReactNode`, not `PrimitiveValue`.** _(`ItemMeta` until SPEC-044's follow-up renamed it on 2026-12-23.)_ TD-06's written instruction to repoint the import at `PrimitiveValue` was wrong: the prop always receives `PageMeta.getDatum` output, declared `string | ReactNode`. Restoring `PrimitiveValue` re-breaks `SpellCard` and `DeityCard` with nine errors.
- **2026-07-22 — `pg` is not dead code.** The raw `postgres` driver was removed in favour of Prisma, but `@prisma/adapter-pg` requires `pg`. `DATABASE_URL` is now the only connection string; `POSTGRES_URL` is gone.
- **2026-07-22 — No flat file beside a directory of the same name.** `app/lib/utils.ts` and `app/lib/data.ts` were deleted and their one surviving export each moved into `app/lib/utils/data/` and `app/lib/data/`. Do not reintroduce the pattern.
- **2026-08-18 — SPEC-009's "rectangles only, no polygons" is superseded; do not re-argue it from the spec.** The non-goal said to revisit only if rectangles proved unusable in practice, and the DM's real map proved exactly that: regions on a hemisphere, and borders like Kang's, cannot be boxed without claiming a neighbour's ground — which makes SPEC-009's own "containment is spatially true" false. Polygon footprints shipped as SPEC-024 on 2026-09-30 (ADR-0019); SPEC-009 §4 carries a dated supersession note and its original text, deliberately.
- **2026-08-30 — "Modifica area" was removed from the map's right-click menu, knowingly, and should not be re-added as a fix.** TD-104 gave a zone one "Modifica" in `PlacePopover`, opening `ZoneEditPanel` (name + description + area); the DM then chose one edit surface over two and had the menu entry deleted. The entry targeted `contextMenuOverArea` — the area the cursor was inside — so it was also the only way to reach an area whose _place_ is awkward to click, under a panel or beneath another marker. That loss was stated before the decision and accepted. If it bites, restore a deliberate entry point and say so; do not reinstate it as though the removal were an oversight.
- **2026-09-09 — `POI.id` stays a stable client key; do not "reconcile" it onto the row when the create resolves.** TD-108's own card called that the better fix and read SPEC-002 §9 as having half-built it. Both were wrong: §9 _warns_ about the swap ("where a bug would hide"), and `usePOIManager`'s note 1 records the stable key as the deliberate choice — `markersRef` is keyed by that id, so re-keying orphans the marker. TD-108 was fixed the other way, by having the hook hand the resolved row id to `onPOIClick`. Reversing this needs an ADR and an atomic re-key of `markersRef`/`operationsRef`/`serverIdsRef`, not a debt fix.
- **2026-09-10 — The map's URL is written with `replaceState`, so back leaves the map; do not switch it to `pushState` as a fix.** TD-82 weighed both and the DM chose this: "up" climbs the tree, back leaves it, and the two never have to agree after a search deep link. Back retracing each hop needs the stack rebuilt from the URL on `popstate`, including places no longer in it, and a client path to the server-only `fetchPlaceAncestryChain` — a spec, not a tweak.
- **2026-09-11 — The `revalidatePath` calls are not dead code, though nothing is cached and no path matches; do not delete them.** Any call flags the Server Action as revalidated, whatever it names, and that flag is the only thing making Next re-render the page with the action's response. TD-105 once recommended deleting them on the "inert" reading; the choice is `refresh()` or corrected paths, per its correction. **Resolved 2026-09-17:** corrected paths won, behind one helper (`revalidateDashboard` in `app/lib/utils/revalidateDashboard.ts`) rather than ~50 corrected literals — see [ADR-0014](./docs/adr/0014-corrected-revalidate-paths-behind-a-helper.md). `refresh()` stays a possible later move, contained to that one file; do not re-propose switching every call site to it without the back/forward check against a production build the ADR leaves open.
- **2026-09-11 — Other game systems go in this repo, not in a fork.** SPEC-018's first draft proposed forking the app for Daggerheart, and the DM rejected it: geography, NPCs and deities are one world played under several rule sets (5e, Daggerheart, later PF2), and a fork would duplicate that world. Do not re-propose a fork to escape the cost of a system dimension — that cost is what [SPEC-018](./docs/specs/018-game-systems.md) is about. The same spec also records that the public repo holds rules structure, never rules content (DPCGL 2.0). **Corollary settled 2026-10-15 (TD-154):** the seed's spell and magic-item prose is _invented_, not the official Italian SRD wording. Substituting real SRD text was the rejected alternative — it would add a CC-BY notice obligation to the repo for demo data that only exists to populate a page. Do not "fix" the seed by pasting rulebook or SRD text into it.
- **2026-08-01 — This project is not "for portfolio"; do not reintroduce that framing.** The stated goal used to be "hardening for portfolio presentation" (this file) and "portfolio-grade" (`docs/PROJECT_STATE.md`); both were reworded to "sustainable to keep working on" — same practical priorities (correctness and tests before features), different reason, because the audience is the maintainer and future agent sessions, not a reviewer. `README.md` was cut from 240 lines to a minimal functional one (stack, quickstart, commands, doc links) in the same pass — its screenshots, "Project status" scorecard and pitch language existed only to be looked at, cost real sync effort (they were already stale twice), and served no session's actual work. `docs/TECH_DEBT_ARCHIVE.md`'s narrative write-ups were deliberately kept as-is despite reading similarly — that content is a working record of what was tried and rejected, not a showcase, and earns its length. Don't re-add screenshots, status badges or reviewer-facing copy to `README.md` on the theory that it "looks unfinished" without them. **Reversed for `README.md` only on 2026-10-15 — see the entry below;** the framing of the project's _goals_ is unchanged.
- **2026-09-17 — TD-112's `tailwind.config.ts` colour overrides are not carried into `global.css`; do not re-add them as a "completeness" fix.** They landed, then were reverted in the same PR: `e2e/a11y.spec.ts` failed `color-contrast` on every dashboard page once `blue-600` actually resolved to the config's `#2F6FEB` instead of v4's default — the active sidebar link's text-on-`sky-100` dropped from 4.58:1 to 3.98:1, under the 4.5:1 AA floor. Because the config was never loaded before TD-112, nobody had ever seen these colours rendered, so restoring them was a new visual change, not a restoration; re-tuning the dozen other `blue-600` call sites individually (pagination, several links, the map panels) was judged riskier with no dev server to check against. `docs/TECH_DEBT.md`'s TD-112 entry has the numbers.
- **2026-09-17 — Not every hand-rolled `<button>` moved onto `BaseButton` in TD-117; the geography/map ones and two text-style triggers were left alone on purpose.** `app/features/geography/*`'s buttons are the item's own "map-control icon buttons" carve-out; `SignOutButton.tsx` is a menu row in the header's account menu (SPEC-037; it was a sidebar tile), which no `BaseButton` variant reproduces; `AssignLocationButton.tsx`'s `variant="text"` trigger is deliberately plain underlined text (SPEC-007 T3), not a button in any variant. Since SPEC-044 T9 the kit's `Button` replaces `BaseButton`, and the same holds for it. Don't re-propose folding these in without a design reason beyond "for consistency" — TD-117's own fix text says to leave a hand-rolled button alone when no variant fits, and none of these three do.
- **2026-09-18 — The vendored map utilities' Earth-geometry maths stays, kept per the DM, 2026-09-18.** `coordinates.ts`/`maps.ts`/`validation.ts`'s unused haversine/±90/±180 helpers (TD-131) are not deleted, only marked vendored and off-limits for this app's pixel maps.
- **2026-09-18 — Deleting a landmark from the map popover now confirms first, reversing SPEC-016 T7's original call.** §5's "deleting and re-creating a landmark is cheap" was the reasoning for shipping it unconfirmed; the DM changed the answer (TD-140). Don't cite that old reasoning to remove the new confirmation dialog.
- **2026-09-17 — No `(parent, position)` unique index for the reorder actions (TD-125).** The duplicate-id bug is closed at the application level in `validateAndReorder.ts` (a `Set`-size check), not with a DB constraint: a unique index would need a migration and would fight the in-transaction position swap, where two rows briefly need to be reachable under positions that will not stay theirs until every update in the transaction has run.
- **2026-09-19 — A domain card's `level`/`type` are `cardLevel`/`cardType` in code, `@map`ped to the spec's columns (SPEC-021 T3).** `pageMetaFields` is one flat namespace, so a second `level` or `type` would silently overwrite spells' or magic items'; `DomainMetaPairs` now checks the Daggerheart metas too. Name new catalogue fields so they do not collide, rather than namespacing the registry.
- **2026-09-22 — This app builds settings; it does not run sessions.** The DM dropped the initiative tracker, the dice roller and the random generators, and had `docs/specs/001-combat-tracker.md` and `docs/domain/5e-combat.md` deleted (both stubs). The encounter builder stays, by explicit exception: it is prep, not play. The test for a new feature is whether it is used while designing the world or while playing in it — `docs/ROADMAP.md`'s _Explicitly not planned_ has the reasoning.
- **2026-09-19 — SPEC-019 T6 closed with no shadow column and no `regexp_replace`: search reads only names and titles.** No free-text search touches a formatted (`RichText`) column, so markup cannot match; `searchIgnoresMarkup.test.ts` pins it. Stripping tags from columns nobody searches is not a fix — if description search is ever specified, it must match `richTextToPlainText` output, and that test is where it fails first.
- **2026-09-24 — "Elimina definitivamente" is not a cascade; SPEC-023 shipped option A.** The DM weighed deleting the whole branch and chose to keep SPEC-010 rule 2 — children move up to the grandparent and lose their position — because that leaves a recovery path (the unpositioned pool) where a recursive delete leaves none. Don't re-propose the cascade as a fix for "it did not delete what I pointed at"; it would be a new spec.
- **2026-09-24 — a place's two popover entries are deliberately one.** "Sposta nei luoghi non posizionati" and "Rimuovi definitivamente" are now the two named outcomes of one "Rimuovi" dialog (SPEC-023), for a landmark too; adding a second destructive entry back "for speed" undoes the spec. `DeletePlaceButton` is `RemovePlaceDialog` and `geography.deletePlace` is `geography.removePlace` since the same change.
- **2026-10-01 — SPEC-031: a creature's statistics link lives on its fight row, not on the NPC; the on-the-fly party size and counts live only in `localStorage`.** The first draft's per-NPC, per-system `npcSystemStats` table was dropped on the DM's answer: everything about fighting stays inside the campaign (DM-only), and an NPC and a plain monster are alike — both link out to their statistics, the NPC also to its page. The DM chose browser-only storage for the page's number of characters and each creature's counted quantity; do not move them to the database "so they sync", and do not grow them into a combat tracker.
- **2026-10-15 — `README.md` is written for a reader now, not for a session, and the operational half moved to `docs/SETUP.md`.** The maintainer's reason is narrow and explicit: the repo is public so a recruiter can read the code, and the README is the one page they will certainly open — so it carries a framing line, a feature overview, an engineering-highlights section, a Mermaid diagram, CI/coverage/licence badges and a five-item reading path. What did _not_ come back: screenshots (text only, by the DM's choice — and [`docs/domain/licensing.md`](./docs/domain/licensing.md) §6 forbids shipping rulebook prose, which a screenshot of a real spell page would), and reviewer-facing copy anywhere in `docs/`. `LICENSE` (MIT) landed in the same change: a public repo offered as readable had none.
- **2026-10-02 — 5e difficulty is SRD 5.2.1's, not the 2014 DMG's; do not "restore" Easy/Medium/Hard/Deadly or the group multiplier.** The DM made SRD 5.2.1 the project's 5e reference. Its three grades are _Facile/Media/Difficile_ in the Italian SRD (which is why the DM's "facile, medio, difficile, letale" sounds like 2014); the fourth band is just "above Difficile". The 2014 thresholds are in no SRD. See SPEC-031 §9 and `docs/domain/5e-encounters.md`.

---

## Definition of done

No change is complete until all of these hold:

- [ ] `pnpm typecheck` passes
- [ ] `pnpm lint` passes
- [ ] `pnpm test` passes; coverage did not drop
- [ ] New behaviour has a test that fails without the change
- [ ] A new UI component has a story (`storyCoverage.test.ts` enforces it), and `pnpm test:storybook` passes
- [ ] Bug fixes have a regression test reproducing the original bug
- [ ] No new `any`, no new `@ts-ignore`, no new `eslint-disable` without an inline reason
- [ ] Docs updated if the change alters architecture, conventions or setup

If you cannot satisfy one of these, say so explicitly in your summary rather than quietly skipping it.

---

## Working style

**Understand before changing.** Read the surrounding code and the relevant `docs/` section first. This codebase has an abstraction (the metadata layer) that is easy to accidentally bypass; a change that hardcodes a field "just this once" is a regression even if it works.

**Small, reviewable changes.** One concern per change. If a task turns out to require touching an unrelated area, stop and ask.

**Report honestly.** If a fix is partial, if a test is skipped, if something is uncertain — say it. A summary that overstates completeness costs more than one that admits a gap.

**Say when the plan is wrong.** If the requested approach conflicts with the architecture or with `docs/TECH_DEBT.md`'s sequencing, push back with a reason before implementing.

**Ask when genuinely ambiguous.** Do not guess at product decisions (what a field means, how a flow should behave). Do not ask about things you can determine by reading the code.

**Prefer deleting to adding.** This codebase's biggest problem is accumulated leftovers, not missing code.

---

## Change workflow

For anything beyond a one-line fix:

1. **Locate** the relevant item in `docs/TECH_DEBT.md` or `docs/ROADMAP.md`. If there isn't one, add it.
2. **For a feature**, write a spec first using `docs/specs/TEMPLATE.md`. Get it agreed before implementing.
3. **Plan** — state the files you will touch and the order, before editing.
4. **Test first** where practical, especially for bug fixes: write the failing test, then fix.
5. **Implement.**
6. **Verify** against the Definition of Done.
7. **Document** — update the relevant `docs/` file. If the change involved a non-obvious architectural decision, write an ADR (`docs/adr/`).

For architectural decisions (choosing a library, changing a data model, introducing a pattern), write an ADR using `docs/adr/TEMPLATE.md` **before** implementing. The ADR is where the reasoning lives; the code only shows the outcome.

---

## External skill packs

Five skills from [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) are installed, in **`.agents/skills/`** (not `.claude/skills/`):

| Skill                          | Used for                                                      |
| ------------------------------ | ------------------------------------------------------------- |
| `security-and-hardening`       | TD-01, TD-02 — auth guards, boundary validation, OWASP checks |
| `test-driven-development`      | TD-03 and every subsequent change — red-green-refactor        |
| `code-review-and-quality`      | Self-review before any commit; change sizing                  |
| `debugging-and-error-recovery` | Any failing test or unexpected behaviour                      |
| `incremental-implementation`   | TD-19, TD-09, TD-21 — the wide refactors                      |

**Keeping them current.** The skills are vendored copies, plus the `.agents/references/` files they link to; `.agents/UPSTREAM` records the upstream commit. `scripts/sync-agent-skills.sh` re-syncs them (pass a skill name to add one), and `.github/workflows/sync-agent-skills.yml` runs it every Monday and opens a PR when upstream changed — Dependabot cannot track vendored markdown, and a git submodule was rejected because every clone and agent session would have to initialise it or silently lose the skills. Do not hand-edit vendored files; the next sync overwrites them.

**Precedence.** The pack supplies _method_ — how to do TDD, how to run a security review, how to slice a refactor. This file and `docs/` supply _constraints_ — what is true about this codebase specifically.

**Where they conflict, this file wins.** The pack cannot know that the metadata layer is string-keyed, that a partial rename silently breaks filters, or that a generic forms folder once held dead duplicates. Do not let a generic workflow override a project rule in the _Non-negotiable rules_ section above.

**Not installed, deliberately:**

- `spec-driven-development` and `planning-and-task-breakdown` — this project uses `docs/specs/TEMPLATE.md` and the change workflow below. Two overlapping spec systems produce inconsistent behaviour between sessions. If you think the pack's version is better, replace ours deliberately and write an ADR — do not run both.
- `performance-optimization` — premature. Measure after Phase 2, and only if there is a complaint.
- The `/ship` skill and deploy tooling — there is no deployment pipeline yet.

Adding more skills from the pack is fine; record it here when you do.

---

## Commits and PRs

Conventional Commits:

```
feat(spells): add level range filter
fix(auth): require session on delete endpoints
refactor(meta): make PageMeta a discriminated union on fieldType
test(data): cover getQuery array filtering
docs(adr): record Vitest migration decision
chore(deps): pin next and react to exact versions
```

Scopes: `spells`, `magicitems`, `png`, `deities`, `maps`, `auth`, `meta`, `data`, `ui`, `ci`, `deps`.

One logical change per commit. Do not mix a refactor with a behaviour change — reviewers cannot separate them, and neither can `git bisect`.

Reference the debt ID where one applies: `fix(auth): require session on delete endpoints (TD-01)`.

---

## Where things live

```
app/api/**                    route handlers (DELETE, GeoJSON, map and record images)
app/[locale]/dashboard/[system]/**  authenticated pages (locale: TD-21; system: ADR-0013)
app/lib/config/**             ← metadata declarations (start here for field changes)
app/lib/data/<domain>/**      ← data access, one function per file
app/lib/definitions/**        enums / interfaces / types, one per file
app/lib/hooks/**              page manager + filter hooks
app/lib/utils/**              pure helpers and validators
app/modules/maps/**           self-contained Leaflet module
app/**/*.stories.tsx          a component's stories, beside it (ADR-0021)
.storybook/**                 Storybook config, server-module stubs, mocks, fixtures
app/features/records/forms/** metadata-driven form machinery (EntityForm, inputs/, resolvers)
app/components/<family>/**    domain-free UI kit, one folder per component (ADR-0030)
app/features/<domain>/**      domain components, app shell, record list/form machinery (ADR-0030)
app/styles/**                 global.css (Tailwind @theme tokens), fonts.ts
prisma/schema.prisma          data model
docs/**                       state, architecture, debt, testing, roadmap, ADRs, specs
```

---

## Bringing research into the codebase (Cowork → Claude Code)

Design and research often start in a Cowork/Chat session or a claude.ai Project.
**A Claude Code session cannot read a Project's knowledge or memory** — the two
are separate systems (verified 2026-07-22). The only bridge is the filesystem: the
product of that thinking has to be **committed to the repo as a file** before an
agent here can build against it.

- **Reference rules** (how the game works) go in `docs/domain/`, restated in our
  own words. **Game mechanics are not copyrightable; rulebook text is** — restate
  the systems, never paste manual prose, never commit the PDFs. Prefer the SRD
  5.1 (Creative Commons). See [`docs/domain/README.md`](./docs/domain/README.md).
- **Feature intent** (what we build and why) goes in `docs/specs/`, using the
  existing template. A spec cites the domain files it depends on.
- Claude Code reads PDFs directly (up to 20 pages at a time), but the durable
  pattern is to distil first and commit the distilled markdown, not the source.

The loop: research in Cowork → commit distilled notes to `docs/domain/` and a
spec to `docs/specs/` → Claude Code builds against them → PR.

---

## Related documents

| Document                                             | Read it when                                        |
| ---------------------------------------------------- | --------------------------------------------------- |
| [`docs/SETUP.md`](./docs/SETUP.md)                   | Installing or running it locally; E2E prerequisites |
| [`docs/PROJECT_STATE.md`](./docs/PROJECT_STATE.md)   | Starting a session; you need the inventory          |
| [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)     | Touching the metadata layer, data access or auth    |
| [`docs/domain/`](./docs/domain/)                     | Building a game feature; you need the 5e rules      |
| [`docs/TECH_DEBT.md`](./docs/TECH_DEBT.md)           | Deciding what to work on; checking sequencing       |
| [`docs/TESTING.md`](./docs/TESTING.md)               | Writing any test                                    |
| [`docs/AGENT_WORKFLOW.md`](./docs/AGENT_WORKFLOW.md) | Always — how to work in a session (imported above)  |
| [`docs/ROADMAP.md`](./docs/ROADMAP.md)               | Planning; recording a feature idea                  |
| [`docs/adr/`](./docs/adr/)                           | Making or revisiting an architectural decision      |
| [`docs/specs/`](./docs/specs/)                       | Building a feature                                  |

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
