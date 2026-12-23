# Testing Strategy

**Last updated:** 2026-08-08
**Stack:** Vitest + Testing Library (unit/integration) · Playwright (E2E) · MSW where network mocking is needed
**Decision record:** [ADR-0002](./adr/0002-testing-stack.md)

---

## 1. Where we are

**Migrated to Vitest on 2026-07-22 (TD-03).** Coverage crossed the 70% Phase 2 exit criterion on 2026-08-04 with TD-46's Tier 2 maps suites, and is enforced in CI as a ratchet — see §2.

> **Do not read a test count out of this file.** Until 2026-08-08 this paragraph said "807 tests across 116 files" while §1's own table thirty lines below said "267 unit tests across 35 files" — the same document, disagreeing with itself by a factor of three, and both figures wrong. Neither is recorded here any more. Run the command:
>
> ```bash
> pnpm test 2>&1 | tail -4          # unit tests and files
> pnpm test:e2e --list | tail -1    # E2E tests and files (needs .env.test, see §2)
> ```
>
> This is [`docs/README.md`](./README.md#keeping-them-honest)'s rule applied to the file that had broken it worst: _counts and statuses rot; prose about why does not._

**How the 70% gate was reached (2026-08-02 → 2026-08-04).** TD-44 checked whether the coverage denominator was undercounting (it was not — `coverage.all` is unconditional default behaviour on Vitest 4), then re-scoped the remaining gap into TD-45 (page-level route components) and TD-46 (`app/modules/maps/components/**`), both closed 2026-08-04. **The per-item narrative moved to [`TECH_DEBT_ARCHIVE.md`](./TECH_DEBT_ARCHIVE.md) on 2026-08-08**; what was worth keeping here is the technique, below.

### Techniques that took a while to work out

Reach for these before rediscovering them. All are in use in the suites named.

- **Leaflet** — mock the `leaflet` module itself (`L.map()`, event wiring), not a wrapper hook around it. `LeafletMap.test.tsx`. The raw canvas is the only genuinely untestable part (see "Explicitly out of scope"); everything above it is ordinary React.
- **A panel that is CSS-collapsed rather than unmounted** (`max-h-0`/`opacity-0`) — assert on the element's class list, not on the absence of its text, which is still in the DOM. `MapSearchBar.test.tsx`, `MapDetailsPanel.test.tsx`.
- **Debounced input** — `vi.useFakeTimers()` with `advanceTimersByTimeAsync`. `MapSearchBar.test.tsx`.
- **A Radix `DropdownMenu` in jsdom** — `fireEvent.pointerDown` then `fireEvent.click` on the trigger opens it. No `user-event` dependency needed. `MapUser.test.tsx`.
- **Opening a Radix overlay twice in one file** — `vitest.setup.ts` resets focus in a `beforeEach`, and that hook is load-bearing. jsdom 30.1.0 keeps pointing at a focused element after Testing Library unmounts it, so the next `focus()` fires a stray `blur` at `window`; Radix's menu root closes on exactly that, and the second and later opens in a file died in the same tick. The hook is a `beforeEach` on purpose — Vitest runs `afterEach` hooks in reverse registration order, so anything declared in `vitest.setup.ts` runs after Testing Library's cleanup, too late to blur an attached node. `MapUser.test.tsx` is the suite that catches it.
- **Responsive components** — test the desktop branch only; jsdom's default `window.innerWidth` already reads as desktop, and the mobile `Drawer` branch is deliberately not exercised. `MapPOIPanel.test.tsx` set this convention.
- **Repeated page shapes** — cover each shape once, not once per domain. `spells/page.tsx` stands in for `deities`/`magicitems`/`npc`; the same for the admin list and "new item" patterns. TD-45's ten files.
- **A component whose children each have their own suite** — stub the children and test only this component's own logic. `WorldMap.test.tsx`.
- **A hoisted mock reference, not `vi.mocked(prisma.x.y)`** — the latter trips `unbound-method` outside `__test__/**`, where the rule is off. `createPoi.test.ts` documents why; `fetchDerivedAncestry.test.ts` follows it.
  **Playwright landed 2026-07-25 (TD-24).** `pnpm test:e2e` runs against a real database and a dev server it starts itself. In CI it runs instead against a production build (`E2E_WEB_SERVER=start`) split across four shards, each with its own database ([ADR-0025](./adr/0025-parallel-sharded-ci-with-docs-only-skip.md)) — so a spec must not rely on rows another spec file created. Nothing is skipped. The suite has grown steadily with the SPEC-004 map work; `pnpm test:e2e --list` is the honest way to see its current size (requires `.env.test`, see §2).

> **Two warnings before you run either suite.**
>
> **`pnpm test:e2e` writes to a dedicated `.env.test` database, never `.env`'s (TD-65).** The CRUD specs create, edit and delete real records, and `.env`'s database is the real one you develop against — a 2026-08-06 incident found e2e debris (`"E2E World …"`, `"E2E POI …"` rows) sitting in it, undetected, because nothing enforced the separation `docs/TESTING.md` only used to _ask_ for. `playwright.config.ts` now enforces it structurally instead:
>
> 1. Copy `.env.test.example` to `.env.test` and create a second database inside the same Postgres container — same credentials as `.env`, a different name (the file has the exact commands).
> 2. Apply migrations to it: `DATABASE_URL="<.env.test's URL>" pnpm prisma migrate deploy`. Not `db push` — `db push` only diffs the schema shape, so it skips migration files entirely; `add_faction_table_and_fk` seeds the `faction` table with a raw-SQL `INSERT`, and `db push` leaves that table empty, which then fails `pnpm db:seed` on `npc`'s foreign key to it (TD-73). Likewise `spec014_calendar_schema` inserts the universal date system and the `calendarSettings` row, and adds the calendar's partial unique indexes and CHECKs — none of which `db push` creates, and none of which the seed recreates.
> 3. `pnpm test:e2e` reads `.env.test`'s `DATABASE_URL` and passes it explicitly to the dev server it spawns — `.env`'s value is never used for this. It refuses to start if `.env.test` is missing, has no `DATABASE_URL`, or that value is identical to `.env`'s.
> 4. It also never reuses an already-running `pnpm dev` on `:3000` (`reuseExistingServer: false`, unconditionally) — that was the actual mechanism behind the 2026-08-06 incident: a manually-started dev server against the real `.env` got silently attached to instead of the e2e-configured one. A stray server on `:3000` now makes the suite fail on a port conflict instead of writing to the wrong place.
>
> In CI none of this applies: the `e2e` job provisions its own disposable Postgres service and sets `DATABASE_URL` directly as a job env var, so `playwright.config.ts` skips the `.env.test` check there entirely (see `.github/workflows/ci.yml`).
>
> **No spec may assume how much data exists.** Every count is read off the page and every assertion is relative to it, because the same suite runs against a 4-row seed and against a 361-spell library. Two rules follow from getting this wrong once: a record a spec creates is _not_ on page 1 of a real list, so look it up with `?query=`; and a click on a filter must wait for hydration, or it lands on server-rendered markup with no handler attached and is silently swallowed.
>
> **Anything under `.claude/worktrees/` is a second checkout of this repo.** Both runners walk the filesystem, so a leftover agent worktree makes Vitest collect every suite twice (117 tests read as 228, coverage as 30%) and makes ESLint report thousands of duplicate findings. Both configs now ignore `.claude/**`.

**The load-bearing suites**, listed because they are the ones §2 says must be right — not as an inventory, which would rot. Counts are omitted for the same reason; run the suite:

| Suite                                                      | Notes                                                                      |
| ---------------------------------------------------------- | -------------------------------------------------------------------------- |
| `app/lib/data/getQuery.test.ts`                            | Query construction — the highest-value unit tests in the project, per §3   |
| `__test__/api/deleteEndpoints.test.ts`                     | TD-01/TD-02 — 401, malformed `:id` → 400, and the authed path              |
| `__test__/data/mutationValidation.test.ts`                 | TD-02 — valid writes, invalid rejected, field-keyed errors, partial update |
| `app/lib/data/validation/buildEntitySchema.test.ts`        | TD-02 — every declared default passes its domain's schema                  |
| `__test__/data/mutationGuards.test.ts`                     | TD-01 — each mutation throws and never writes without a session            |
| `__test__/auth/session-guards.test.ts`                     | TD-01 — the `requireDm` / `requireApiDm` helpers directly                  |
| `__test__/utils/generatePwdHash.test.ts`                   | Rewritten; the old version could never pass                                |
| `app/lib/utils/data/sortByField/index.test.ts`             | Carried over                                                               |
| `__test__/utils/parseSerializedArray.test.ts`              | Carried over                                                               |
| `__test__/utils/createEmptyArray.test.ts`                  | Carried over — was never collected before, the filename was malformed      |
| `app/features/records/forms/inputs/Select/Select.test.tsx` | Carried over                                                               |

The E2E specs are listed in §3.

**Still missing, and deliberately so:** integration tests against a real Postgres. Described below, not started. (The Playwright layer that used to be listed here landed with TD-24 on 2026-07-25.)

---

## 2. Target: what we test and why

Not "100% coverage". Coverage is a diagnostic, not a goal. What matters for this project is that the four things a reviewer would poke at are provably correct:

1. **Nobody can write to the database without a session.** (TD-01)
2. **Invalid input never reaches Prisma.** (TD-02)
3. **The metadata layer produces the right query for a given set of filters.** (the core abstraction)
4. **A user can complete each CRUD flow end to end.**

Everything else is supporting cast.

### The pyramid, sized for this project

```
        ╱  E2E — Playwright  ╲            one spec per critical flow
       ╱   critical user flows ╲
      ╱─────────────────────────╲
     ╱  Integration — Vitest     ╲        not started — see below
    ╱   data layer + Server        ╲
   ╱    Actions against a real DB   ╲
  ╱───────────────────────────────────╲
 ╱   Unit — Vitest                     ╲  the bulk of the suite
╱    pure functions, hooks, components  ╲
─────────────────────────────────────────
```

### Coverage targets

| Area                                   | Target  | Rationale                                                                |
| -------------------------------------- | ------- | ------------------------------------------------------------------------ |
| `app/lib/data/**`                      | 90%     | Query construction and mutations — the risky part                        |
| `app/lib/utils/**`                     | 95%     | Pure functions, trivial to cover                                         |
| `app/lib/config/**`                    | 80%     | Metadata correctness is load-bearing                                     |
| `app/lib/hooks/**`                     | 70%     | State logic                                                              |
| `app/components/**`, `app/features/**` | 60%     | Behaviour, not markup                                                    |
| `app/modules/maps/**`                  | 50%     | Leaflet is hard to test headlessly; cover hooks and utils, not rendering |
| **Overall gate**                       | **70%** | Enforced in CI, ratcheted upward over time                               |

**No row exists for `app/modules/maps/components/**` rendering** (737 lines; both TD-46 tiers now covered — Tier 1 on 2026-08-04, Tier 2 on 2026-08-04). Scoped as TD-46 rather than given a target here, since a target with nothing behind it invites the same drift TD-44 was opened to fix. The sibling gap this row used to cover — page-level Next.js route components (`app/[locale]/dashboard/**`, `app/ui/geography`) — was closed by TD-45. **Not e2e-only, unlike the raw Leaflet canvas itself** (jsdom genuinely can't render that, see "Explicitly out of scope" below): TD-46 found most of this tree — panels, forms, lists — is regular React UI, testable in Vitest with the Leaflet/map hooks and the `leaflet` module itself stubbed, the same pattern `WorldMap.test.tsx` already used.

Set the CI threshold to whatever you actually achieve at the end of Phase 1, then never let it drop. A threshold you have to disable to merge is worse than no threshold.

**Current thresholds are 74/75/73/73 (lines/functions/branches/statements)**, raised 2026-08-13 after an audit found the gate had grown slack relative to the suite's actual coverage. They are a ratchet: raise them whenever a change adds real coverage, never lower them. The table stays the destination.

---

## 3. What each layer covers

### Unit — Vitest + Testing Library

Fast, no I/O, no database.

**Pure functions** (`app/lib/utils/`) — the easiest wins, and they already have a partial suite worth keeping:

- `validators/*` — `isValidString`, `isNumberArray`, `isObjectArray`, `isValidDataArray`, `isKeyOfItem`, … Table-driven tests with `it.each`.
- `data/parseSerializedArray` — malformed JSON, empty string, nested arrays.
- `data/sortByField` — already tested; extend with nulls, mixed types, stable-sort behaviour.
- `data/getDataLabel` — missing value, `shortLabel` fallback.
- `data/getSearchParam`. (The old `setSearchParams` helper was deleted in TD-05 — it was dead and broke `rules-of-hooks`.)

**Query construction** (`app/lib/data/getQuery.ts`) — the highest-value unit tests in the project. `getQuery` is a pure function from `(searchParams, enabledMeta)` to a Prisma query object, so it can be tested exhaustively with no database:

```ts
describe("getQuery", () => {
  it("builds a case-insensitive contains filter from `query`", () => {
    expect(getQuery({ query: "fire" }, [SpellMetaField.name]).where)
      .toEqual({ name: { contains: "fire", mode: "insensitive" } });
  });

  it("uses hasSome for array fields", () => { … });
  it("ignores params that fail their field-type validator", () => { … });
  it("computes skip from page and itemsPerPage", () => { … });
  it("falls back to ascending name ordering", () => { … });
});
```

**Hooks** — `renderHook` from Testing Library for `usePageManager`, `useFilterController`, `useMapControls`, `useMeasurement`, `usePOIManager`.

**Components** — behaviour, not snapshots. Delete `dashboard-snapshot.tsx`: snapshot tests of markup break on every styling change and assert nothing meaningful. Test instead: `Select` opens and reports the chosen value; `PageForm` renders the controls its metadata declares; `pagination` disables at boundaries; `Button` stays focusable while pending and never submits unless asked (`app/components/buttons`, SPEC-044).

### Integration — Vitest against a real Postgres

Run against a disposable Postgres (Testcontainers, or a `docker-compose.test.yaml` service) — **not** a mocked Prisma client. Mocking Prisma tests your mock, not your query.

- Each `create*` / `update*` / `delete*` function: happy path, not-found, constraint violation.
- Each `fetchFiltered*`: filtering, sorting, pagination boundaries, empty result.
- `getXCount` agrees with `fetchFilteredX` for the same filter (this is TD-12's regression test).
- **Auth guards** ✅ done in TD-01: every DELETE handler returns 401 and every `create*`/`update*` mutation throws without a session, each with a test (`__test__/api/`, `__test__/data/mutationGuards.test.ts`, `__test__/auth/`). These run without a database — the guard rejects before any query — so they live in the unit suite, not the integration one.
- **Validation** ✅ done in TD-02: every mutation rejects a malformed payload with field-keyed errors and writes nothing, and a malformed route `:id` returns 400. Like the auth guards, these need no database and live in the unit suite.

Each test seeds and truncates its own fixtures. No shared mutable state between tests.

### E2E — Playwright

Chromium in CI; add Firefox and WebKit once the suite is stable. E2E is expensive and each spec must earn its place — but the ceiling this line used to set ("roughly eight specs, no more") was passed deliberately during the SPEC-004 map work, where the flows genuinely are end-to-end. The rule is that each one earns its place, not that there are eight.

| Spec                      | Flow                                                                                                                                 | Built as                                                                                                                         |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `auth.spec.ts`            | Log in with valid credentials → dashboard. Invalid credentials → error, no redirect. Unauthenticated `/dashboard/spells` → `/login`. | ✅ as planned, plus the 401 on a DELETE route                                                                                    |
| `spells-crud.spec.ts`     | Create a spell → appears in list → edit → delete → gone.                                                                             | ✅ as planned, plus a cancel-the-delete case                                                                                     |
| `npc-crud.spec.ts`        | Same for NPCs (the domain with the most fields).                                                                                     | ✅ as planned (was `png-crud.spec.ts` until TD-19)                                                                               |
| `filtering.spec.ts`       | Apply filter → list narrows → filters survive reload → reset clears them.                                                            | ✅ its skipped case found TD-27; fixed, `fixme` gone                                                                             |
| `pagination.spec.ts`      | Navigate pages, verify the count matches the rows.                                                                                   | ◑ count-vs-rows only; 30/page against 4 seeded rows is one page                                                                  |
| `map.spec.ts`             | Map loads, tile/world switching works, right-click opens the context menu.                                                           | ✅ mount + world switching + context menu; POI/marker/measurement CRUD split out to their own specs (TD-46)                      |
| `map-poi-crud.spec.ts`    | "My Places" POI panel: add → appears in list → edit → delete → gone.                                                                 | ✅ TD-46 sub-slice (2026-08-04)                                                                                                  |
| `map-measurement.spec.ts` | Context menu "Measure" → distance mode → place points → running distance updates → finish → close.                                   | ✅ TD-46 sub-slice (2026-08-04); area mode not covered, same UI shape                                                            |
| `validation.spec.ts`      | Submit an empty required field → inline error, nothing written.                                                                      | ✗ not writable — see below; covers `:id` → 400 instead                                                                           |
| `a11y.spec.ts`            | `@axe-core/playwright` over each main page (supports TD-15).                                                                         | ✅ **zero**-violation gate, eleven pages plus a data-dependent campaign/adventure test (SPEC-013 T10), and a keyboard focus test |

**Where they differ from this plan, and why** (full detail in TECH_DEBT.md TD-24):

- **`validation.spec.ts`** — every string field's validator is a bare `z.string()`, so an empty `nome` is valid and saving it is correct. There is no required-field error to assert until TD-02's open product decision is made.
- **`pagination.spec.ts`** — `DEFAULT_ITEMS_PER_PAGE` is 30 and the seed inserts 4–5 rows per domain, so every list is one page. This is a limitation of the _seed_, not of the app: the DM holds a real dataset (361 spells, 119 NPCs, 62 magic items) which at 30 per page is 13 pages of spells. Turning that into an E2E fixture — or into the seed itself — is what unlocks the multi-page assertions this spec currently cannot make, and would make every other spec exercise realistic volumes.
- **`map-poi-link.spec.ts`** — removed (SPEC-008 T8). It tested TD-14's "a landmark POI optionally links to an NPC/deity" popup, a feature dropped when `poi`'s reshape into the landmark-only table left no `linkedType`/`linkedId` columns for it — superseded by `npc`/`deities`' own `zoneId`/`poiId` pointing the other way.
- **`a11y.spec.ts`** — no longer differs. It shipped under TD-24 as a known-violations allowlist because a zero gate would have been red on arrival; **TD-15 then closed the violations and made it a zero gate** (`expect(summary).toEqual([])`). What the allowlist contained: `color-contrast` on every primary button — white on `violet-500` measured 4.4:1 against the 4.5:1 that 14px text needs, missing by a tenth — plus `link-name` on the icon-only sidebar and pagination links, and `button-name` on the sort controls. One entry, `aria-toggle-field-name`, had already been fixed before the pass began, which is exactly the failure mode an allowlist has. SPEC-013 T10 added the campaign and adventure pages as a separate test in the same file rather than two more `PAGES` entries: what those pages render depends on data (the campaign page is a creation form until the one campaign exists; the adventure page needs a real id in its URL), so the test builds its fixtures first, idempotently, the same way `world.setup.ts` does for the root place — the campaign has no delete action (T6, deliberate), so "E2E Campaign" persists in the e2e database after the first run, like the root place does. Each page is scanned with its add-forms open, so the bespoke ADR-0011 forms are inside the scan too.

**Three selector traps.** The `role="dialog"` element has no bounding box (its children are `fixed`), so Playwright reports it hidden — assert on something inside it. And each dialog renders its title twice, so a heading query inside one is a strict-mode violation. And on the map, `MapPOIPanel` covers the leftmost 384px of the map container whenever it is open — which it is for the whole of any flow that has just saved a place, since a save returns the panel to list view. A marker created there is painted over and cannot be pressed, so a spec driving a real mouse gesture (`page.mouse.down()`, not `dispatchEvent`) must place its target clear of it; check with `document.elementFromPoint` at the marker's centre when a gesture mysteriously does nothing. That is TD-101 in one line: it cost a quarantined spec and five days of suspecting `L.Draggable`.

Use `page.getByRole` / `getByLabel`, not CSS selectors — role-based queries double as accessibility assertions.

**Cloud sessions.** A Claude Code cloud container has no Docker and no `.env`, so the local setup above does not apply. `scripts/cloud-setup.sh` does the equivalent: it installs and starts a local Postgres, creates a dev database and a separate E2E one, writes `.env` and `.env.test` only if they are missing, applies migrations and the seed to both, and installs Chromium. It is idempotent, so a session can run it again after a reset. Point the cloud environment's setup script at `bash scripts/cloud-setup.sh` if it has one; otherwise it is a session's first command. The credentials are the fixed, throwaway ones CI uses — nothing in a cloud container is the DM's real data, which stays on the maintainer's machine.

**First run in a real cloud container: 2026-09-30.** Setup, `pnpm typecheck`, `pnpm test`, `map.spec.ts` and `map-unplace.spec.ts` all passed after one change. Playwright's Chromium download failed — the container's egress proxy answers 403 for `cdn.playwright.dev` — so the script now falls back to the Chromium the image ships at `$PLAYWRIGHT_BROWSERS_PATH/chromium`: it appends `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to `.env.test`, and `playwright.config.ts` (note 5) hands that to `launchOptions.executablePath`. Unset everywhere else, CI included. What the container cannot do, recorded here rather than worked around:

- **Playwright's own browser.** With `cdn.playwright.dev` blocked, E2E runs on the image's Chromium 141, not the 153 that Playwright 1.63 pins, so a spec that depends on a newer browser feature can pass in CI and fail here, or the reverse. Allowlisting the host in the environment's network policy makes the fallback unnecessary. The image's own apt PPAs (`deadsnakes`, `ondrej/php`) are blocked as well; `apt-get update` warns and carries on, since nothing here needs them.
- **Node 24.** The image puts Node 22 first on `PATH` (20 and 21 are also in `/opt`); `package.json` and CI want ≥ 24. pnpm prints `Unsupported engine` on every command and nothing failed, but a Node-24-only API would break here first. nodejs.org is reachable, so `nvm install 24` in the session's own shell is possible; the script does not try, because a child process cannot change its caller's `PATH`.
- **Untested branches.** Postgres 16 was already installed and the session runs as root, so the script's `apt-get install postgresql` and `sudo` paths have still never run.
- **`pnpm typecheck` after an E2E run** failed twice in four runs on a corrupt file `next dev` left in `.next/dev/types`. That was not specific to the cloud or to E2E: it was a race inside `next dev`'s startup. Fixed by TD-148 (2026-09-30), which stopped `pnpm typecheck` reading that directory; the write-up is in `TECH_DEBT_ARCHIVE.md`. A bare `pnpm exec tsc --noEmit` still reads it through `tsconfig.json`, so a corrupt file there fails that command and not the script.
- **After a container restart (seen 2026-10-01).** A cloud container can be restarted under a live session (uptime resets; the MCP servers reconnect). Two things then fail confusingly:
  - **Postgres is down.** Specs fail on `Can't reach database server` / `connection refused`. `service postgresql start` brings it back; the data survives.
  - **The first Turbopack compile is cold.** `pnpm test:e2e` dies with `Timed out waiting 120000ms from config.webServer` before any test runs: the first request to `/` compiles `/[locale]/login` from scratch, which took 158 s once. Warm it first, then run Playwright: start `pnpm dev`, `curl -s -L -o /dev/null --max-time 400 http://localhost:3000/`, stop the server (by PID, below), and only then `pnpm test:e2e …`. Raising `webServer.timeout` was not done: CI never needs it.
- **Stopping a dev server by hand.** `pkill -f "next dev"` also matches — and kills — the shell running it, since that shell's command line contains the same words (exit 144, and everything after it in the command is lost). `ss` is not installed either. Find the PID listening on :3000 another way (`fuser 3000/tcp`, or `lsof -i :3000` where present) and kill that, or let `timeout` end a server started under it. Remember `reuseExistingServer: false`: anything left on :3000 makes the next `pnpm test:e2e` refuse to start.
- **A cold first spec is a real signal, not noise.** TD-152's map failure reproduced locally only on the first spec after a cold start, and again under 6× CPU throttling (`Emulation.setCPUThrottlingRate` through a CDP session, in a throwaway copy of the spec). Use throttling to reproduce a CI-only timing failure before fixing it; delete the copy afterwards.

### Stories — Storybook + Vitest browser mode

**Added 2026-11-05 ([ADR-0021](./adr/0021-storybook-for-ui-components.md)).** A component's stories sit beside it as `Component.stories.tsx`, and each one is a test as well as a catalogue entry. `pnpm test:storybook` renders every story in headless Chromium, runs its `play` function, and fails on any axe violation in the page. `pnpm storybook` serves the same stories at `http://localhost:6006`, with docs, controls, and a toolbar for the locale (it/en) and the viewer (DM/player).

**What a story file holds.** It has a `meta` with the component and default `args`. It has one story per state worth seeing: empty, filled, error, read-only, loading. A `play` function asserts whatever the state is _for_. Query by role and accessible name, as in a unit test. The default locale is Italian, so names are the Italian copy. `SpellForm.stories.tsx` is the pattern for a domain form, `DeleteButton.stories.tsx` for a component that calls `fetch`, and `SideNav.stories.tsx` for an async Server Component.

**Server Actions and database modules are spies.** Any module that starts with `"use server"` or imports the Prisma connection is replaced in Storybook by `fn()` spies (`.storybook/serverModuleStubs.ts`). Each resolves `undefined` until a story says otherwise. Import the real path and set the answer in `beforeEach`. Storybook resets it before the next story:

```tsx
import createSpell from "@/app/lib/data/spells/createSpell";

export const Create: Story = {
  beforeEach: () => {
    mocked(createSpell).mockResolvedValue({ ok: true });
  },
  play: async ({ canvas, userEvent }) => {
    // …
    await waitFor(() => expect(createSpell).toHaveBeenCalled());
  },
};
```

A server module that exports something other than a function or a literal cannot be stubbed. `.storybook/serverModuleStubs.test.ts` fails on it in `pnpm test`, and names the file.

**Everything else the app's runtime provides:**

| Need                                   | How                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A URL, query params, `[system]`        | `parameters.nextjs.navigation: { pathname, query, segments: [["system", "dnd5e"]] }`; the preview defaults to `/dashboard/dnd5e`                                                                                                                                                                                                                                                                                                                                                                                                |
| What the router was asked to do        | `getRouter()` from `@storybook/nextjs-vite/navigation.mock`: `expect(getRouter().replace).toHaveBeenCalledWith(…)`                                                                                                                                                                                                                                                                                                                                                                                                              |
| A `fetch` answer (the `DELETE` routes) | `spyOn(globalThis, "fetch").mockResolvedValue(new Response(…))` in `beforeEach`                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Copy from a Server Component           | Nothing to do: `next-intl/server` is aliased to `.storybook/mocks/nextIntlServer.ts`, over the real catalogues                                                                                                                                                                                                                                                                                                                                                                                                                  |
| A Daggerheart page                     | `parameters: { nextjs: dhPage("/adversaries", { view: "cards" }) }` from `.storybook/fixtures/daggerheart.ts`: it sets the `daggerheart` system segment, which `useGameSystem` reads                                                                                                                                                                                                                                                                                                                                            |
| A record's image                       | `portrait` from `.storybook/fixtures/images.ts`, served from `.storybook/public/api/record-images/`                                                                                                                                                                                                                                                                                                                                                                                                                             |
| A record                               | `.storybook/fixtures/<domain>.ts`, with prose invented for this repo, never rulebook or SRD text (CLAUDE.md, 2026-10-15)                                                                                                                                                                                                                                                                                                                                                                                                        |
| A Leaflet map                          | `MapStage` and `waitForMap` from `.storybook/fixtures/maps.tsx` mount the real `MapProvider` and `LeafletMap`; `mockWorld()` in `beforeEach` answers the map hooks' Server Actions. The map image is `worldMapUrl`, a PNG drawn for this repo in `.storybook/public/api/maps/`; no tile server (a tile layer's URL can carry a query string, which the static server ignores). Leaflet reads `clientX`/`clientY` off the DOM event, so a click on the map is `dispatchEvent(new MouseEvent("click", …))`, not `userEvent.click` |
| A dialog, menu or toast                | `screen`, not `canvas`: they render in a portal outside the story root                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

**Accessibility.** `a11y.test` is `"error"` for every story, over the whole `body`. A violation in the component itself goes in a debt item, and its stories set `parameters: { a11y: { test: "todo" } }` with a comment naming the item, as TD-155's four contrast failures did until they were fixed. They never set `"off"`. Render a component on the surface it lives on, with a decorator if the app always puts it inside a coloured container. Axe measures the background it finds, and Storybook's canvas is white: TD-155 "fixed" `DescriptionItem` against that white canvas, and TD-157 had to undo it on the dark cards where it actually lives. Under test, framer-motion animations are skipped (`.storybook/preview.tsx`), since axe otherwise measures a dialog mid-fade. Sonner's CSS transition is not framer-motion, so the toast region is checked only in `Toaster.stories.tsx`, after its `play` waits for the toast to settle.

**Coverage.** `.storybook/storyCoverage.test.ts` runs in `pnpm test`. It fails on a component under `app/components/`, `app/features/` or `app/modules/` that no story imports, unless the component is a context with no UI of its own, listed in `.storybook/noUiComponents.ts`. Every other component needs a story in the change that adds it.

**Traps found while setting it up:**

- **`toHaveTextContent(/regex/)` is a type error in unit tests now.** Installing `@vitest/browser-playwright` makes Vitest's own types load its browser-mode jest-dom matchers, and those take a string only. Pass a substring instead; that is what the RegExp without anchors meant anyway.
- **"Vite unexpectedly reloaded a test"** on a first run means the dependency optimiser met a library late. Rerun, and add the library to `UI_DEPENDENCIES` in `.storybook/main.ts`.
- **Headless UI's `Label` needs a `Field`** around it, or it throws. A story of `FormLabel` alone must wrap it.

### Performance — Lighthouse CI

[SPEC-034](./specs/034-lighthouse-in-ci.md), [ADR-0023](./adr/0023-lighthouse-ci-with-lhci.md). The `lighthouse` CI job audits three pages of a production build — the spells list, the new-spell form and the map — three times each with Lighthouse's desktop preset, and `lhci assert` checks the median run against the budgets in `lighthouserc.js`: performance and best-practices scores, LCP, CLS, TBT and the document's server response time (TTFB). The TTFB budget is there because simulated LCP does not see server render time: a 2 s delay in a Server Component left LCP at ~265 ms (SPEC-034 §11, TD-170). Accessibility is reported, not asserted: `e2e/a11y.spec.ts` is the gate. INP needs a real interaction, so this is "LCP, CLS and TBT", never "all three Core Web Vitals".

**Run it locally**, against the E2E database (TD-65), with nothing else on :3000:

```bash
pnpm build
AUTH_TRUST_HOST=true DATABASE_URL="<.env.test's DATABASE_URL>" pnpm start   # another terminal
pnpm lighthouse
```

`AUTH_TRUST_HOST=true` is needed because Auth.js refuses `next start` on localhost otherwise, and the login never reaches the dashboard. In a cloud session, export `PLAYWRIGHT_CHROMIUM_EXECUTABLE` from `.env.test` (`scripts/cloud-setup.sh` writes it when the Playwright download is blocked). Laptop numbers are not CI's and never set a budget.

**What runs, in order:** `scripts/lighthouse/login.ts` signs in through the real form with Playwright's library API and writes the session `Cookie` header to `.lighthouse-auth/` (git-ignored); `lhci collect` audits with that header; `scripts/lighthouse/checkFinalUrls.ts` fails any audit that did not end on the URL it asked for — an expired cookie would otherwise audit `/login` in every page's place and pass; `lhci assert` checks the budgets. In CI, `scripts/lighthouse/summary.ts` then prints each page's medians to the log and the job summary, and `.lighthouseci/` goes to the `lighthouse-report` artifact (7 days).

**Budgets** come from the first CI baseline (SPEC-034 §11) with §9 Q4's margins. A PR that makes a page heavier on purpose raises that page's budget in `lighthouserc.js` and says why; a budget that flakes on `main` is widened through a named debt item that records the spread, never by deleting the assertion. The job is not a required status check yet: that waits for ~10 green runs on `main` and is a branch-protection setting.

### Explicitly out of scope

- Visual regression testing (Percy/Chromatic, or Vitest screenshot assertions) — still not worth the setup cost; ADR-0021 says when stories make it worth revisiting.
- Load testing — single-user tool.
- Testing Leaflet's own rendering — test our hooks around it.
- Snapshot tests of markup.

---

## 4. Migration from Jest to Vitest

**Done 2026-07-22 (TD-03).** The plan, and the four steps that went differently from it, are in [`TECH_DEBT_ARCHIVE.md`](./TECH_DEBT_ARCHIVE.md) — moved there on 2026-08-08 because 88 lines of a finished migration, install commands and all, is not what someone opening this file to write a test needs to scroll past.

The one deviation still worth knowing while writing tests: **tests import `describe`/`it`/`expect` from `vitest` explicitly** rather than relying on `globals: true`. Dropping `@types/jest` left them untyped under `tsc`, and explicit imports fix that without a `types` array in tsconfig, which would have overridden the default and pulled the rug on `@types/node`.

## 5. Conventions

**Location.** Unit tests sit beside their subject (`sortByField/index.test.ts` — the pattern already in use). Integration tests in `__test__/integration/`. E2E in `e2e/`.

**Naming.** Describe behaviour, not implementation:

```ts
// ✅ it("returns 401 when no session is present")
// ❌ it("calls auth")
```

**Structure.** Arrange–Act–Assert, with blank lines between the three.

**Fixtures.** Factory functions in `__test__/factories/`, with overridable defaults:

```ts
export const makeSpell = (overrides: Partial<Spell> = {}): Spell => ({
  name: "Palla di Fuoco", level: 3, circle: [Subclass.BardoSapienza], …overrides,
});
```

**No conditional logic in tests.** If a test needs an `if`, it should be two tests.

**One reason to fail.** A test asserting five unrelated things tells you nothing when it goes red.

---

## 6. Definition of done for any change

A change is not complete until:

- [ ] `pnpm typecheck` passes
- [ ] `pnpm lint` passes
- [ ] `pnpm test` passes and coverage has not dropped
- [ ] New behaviour has a test that fails without the change
- [ ] Bug fixes have a regression test reproducing the bug
- [ ] Any change to a user-facing flow has an E2E assertion or an explicit note of why not

---

## 7. Related documents

- [`TECH_DEBT.md`](./TECH_DEBT.md) — TD-03 (broken suite), TD-01/TD-02 (what to test first)
- [`adr/0002-testing-stack.md`](./adr/0002-testing-stack.md) — why Vitest over Jest
- [`../CLAUDE.md`](../CLAUDE.md) — how to ask for tests in AI-assisted sessions
