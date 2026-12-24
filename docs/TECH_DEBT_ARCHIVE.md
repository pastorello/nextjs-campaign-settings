# Technical Debt Archive — closed items

**What this is:** the full write-up for every closed item, TD-01 through TD-36 — what was found, why, the fix, and what it replaced. Moved out of [`TECH_DEBT.md`](./TECH_DEBT.md) on 2026-08-01 so that file stays a working register (summary table + what's actually open) rather than a 1,700-line document nobody opening it for "what should I work on" needs to scroll past.

**Nothing here is stale by design** — this is exactly [`docs/README.md`](./README.md)'s stated policy: _"Keeping the finished item's write-up is deliberate and good — the register is the only record of what was tried and rejected."_ That policy didn't change; only where the record lives did. If you're deciding what to work on next, you want [`TECH_DEBT.md`](./TECH_DEBT.md), not this file. If you want to know why a past decision was made a certain way, or whether something was already tried and rejected, this is where that lives.

Sections below are grouped exactly as they were in the original register — Phase 1, Phase 2, Phase 3 — with each item's own "(original)" problem framing kept alongside its resolution, unedited.

---

## Phase 1 — Correctness and safety

### TD-01 ✅ Unauthenticated delete endpoints and Server Actions — **DONE (2026-07-22)**

**Outcome:** every write path now verifies a session. Two guards, one per boundary shape:

- `app/lib/auth/requireApiSession.ts` — returns a 401 `NextResponse` (or `null`), used by the four DELETE route handlers: `const unauthorized = await requireApiSession(); if (unauthorized) return unauthorized;`.
- `app/lib/auth/requireSession.ts` — throws `UnauthorizedError`, called at the top of all eight `create*` / `update*` Server Actions.

The `delete*ById` functions are not guarded directly: they are internal helpers reachable only through the already-guarded route handlers, so the trust boundary is the handler, not the helper. The GeoJSON `GET` endpoints under `app/api/countries/**` are read-only reference data and out of scope.

**Tests (48 total, +21):** `__test__/api/deleteEndpoints.test.ts` asserts 401-and-no-DB-call for each of the four endpoints (and that a session lets the delete through); `__test__/data/mutationGuards.test.ts` asserts each of the eight mutations throws `UnauthorizedError` and never reaches Prisma without a session; `__test__/auth/session-guards.test.ts` covers the two helpers directly. All were written red-first against the unguarded code.

**Not done, deliberately:** fix step 3 (per-route branching in `authorized`). It is unnecessary — the proxy gates the dashboard on login, and the API boundary is now guarded per-handler, so there is no route class left that needs different treatment. Left as `!!auth?.user`.

The original description follows.

---

### TD-01 (original) 🔴 Unauthenticated delete endpoints and Server Actions

**Where:** `app/api/{spells,deities,magicitems,png}/[id]/route.ts`, `proxy.ts`, all `create*.ts` / `update*.ts` in `app/lib/data/`

`proxy.ts` matches `["/((?!api|_next/static|_next/image|favicon.ico|.*\\.png$).*)"]` — the `api` exclusion means route handlers are never authenticated by the proxy, and none of the four DELETE handlers call `auth()` themselves. An unauthenticated `DELETE /api/spells/1` deletes record 1.

Server Actions have the same problem for a different reason: they are POST endpoints with stable action IDs that the proxy matcher does not meaningfully protect, and no mutation function calls `auth()`.

Compounding this, `authConfig.callbacks.authorized` gates every matched path identically — it now returns `!!auth?.user` and nothing more, so it cannot distinguish a dashboard route from an API route even if the matcher covered the latter. (TD-04 already deleted the dead `isOnDashboard` / `isApiRoute` locals that used to sit unused here, so this is now a genuine "the branching was never written" gap, not a "written and ignored" one.)

**Fix**

1. Add `const session = await auth(); if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });` to every route handler.
2. Add the same guard at the top of every `"use server"` mutation. A small `requireSession()` helper in `app/lib/auth/requireSession.ts` keeps this one line per call site.
3. If per-route branching is actually wanted in `authorized`, implement it now — the unused variables that hinted at it are already gone, so this is net-new logic, not a cleanup.
4. Add an integration test per endpoint asserting 401 when unauthenticated.

**Done when:** every write path returns 401 without a session, and a test proves it.

---

### TD-02 ✅ No input validation at any trust boundary — **Phase 1 steps DONE (2026-07-22)**

**Outcome:** the `validator` every `PageMeta` has always declared is finally executed. Steps 1, 2 and 4 are done; steps 5–6 remain as **TD-02b** (env vars, `localStorage`, GeoJSON, Prisma-result casts), which the item below always scheduled for Phase 2.

- `app/lib/data/validation/buildEntitySchema.ts` composes each entity's declared validators into `buildCreateSchema` (full payload) and `buildUpdateSchema` (partial, `id` required — updates only carry edited fields).
- All eight `create*` / `update*` mutations `safeParse` first and return `MutationResult` (`app/lib/definitions/types/MutationResult.ts`): `{ ok: true }` or `{ ok: false, errors }` with Zod's field-keyed map. Nothing reaches Prisma on failure.
- `app/lib/data/validation/parseIdParam.ts` validates route `:id` segments → **400** instead of `parseInt("abc")` becoming `NaN` in a Prisma `where`. `"1.5"`, `"-1"`, `"0"` and `""` are rejected too.
- The four domain forms show the returned errors via `app/ui/components/FormErrorSummary.tsx` and stay open on failure, instead of closing as though the save succeeded.

**Two findings worth carrying forward:**

- **`pagesConfig` is dead _and_ broken.** TD-02's written fix said to compose the schema from it. It has no importers at all, and its references do not resolve: it accesses `pageMetaFields.tempoDiLancio` / `.tiroSalvezza` / `.titoloPatrono` where the actual keys are lowercase (`tempodilancio`, …), so nine entries are `undefined` at runtime. Worse, a `PageMeta`'s `metaField` string is camelCase (`"sottoClassi"`) while its registry key, the payload key and the DB column are all lowercase (`sottoclassi`) — so keying anything by `metaField` silently mismatches. Validation therefore keys off the real field name and carries its own `entityFieldKeys` list, guarded by a test that every key resolves to a declared validator. **Rebuilding `pagesConfig` belongs to TD-08.**
- **The validators are now enforced exactly as declared, and some are lax.** `nome` is `z.string()` with no `.min(1)`, so an empty name still passes. Tightening them is a product decision, not a wiring one — left alone deliberately.

**Tests (111 total, +63):** `buildEntitySchema.test.ts` proves a payload of every field's declared `defaultValue` passes each of the four domains — the check that catches a validator that never matched the data it guards; `mutationValidation.test.ts` covers valid-writes / invalid-rejected / field-keyed-errors / partial-update per domain; `deleteEndpoints.test.ts` gained 24 malformed-`:id` cases.

### TD-02b ✅ Remaining trust boundaries — **DONE (2026-07-31)**

**Outcome:** the four boundaries steps 5–6 deferred to Phase 2 are now validated, closing Phase 2.

- **Env vars.** `app/lib/config/env.ts` — one Zod schema (`DATABASE_URL: z.string().url()`), parsed once at import time. Replaces `process.env.DATABASE_URL!` in `prisma.ts` and `prismaSeed.ts`; a missing or malformed value now throws immediately, naming the variable, instead of failing three files away in `PrismaPg`'s constructor.
- **`localStorage` POIs.** `app/modules/maps/types/poiSchema.ts` (`poiSchema`) replaces `JSON.parse(stored) as POI[]` in `usePOIManager.loadPOIs`. Entries are validated one at a time; invalid ones are discarded with a `console.warn` and the rest still load — hand-edited or stale storage no longer crashes the map. The category enum is derived from `POI_CATEGORIES` rather than repeating the `POICategory` union, so the two cannot drift apart.
- **GeoJSON.** `app/api/countries/worldGeoJson.ts` (`worldGeoJSONSchema`) replaces the `as GeoJSONData` casts in both `app/api/countries/search/route.ts` and `app/api/countries/[id]/route.ts` — a corrupt `world.geojson` now logs and degrades (empty list / 500) instead of an unchecked cast failing later at whichever field happened to be read. Separately, `MapMain.tsx`'s POI _import_ dialog — genuinely untrusted, user-supplied input, unlike the app's own bundled `world.geojson` — gained `poiGeoJSONSchema`, replacing `JSON.parse(text) as POIGeoJSON`.
- **Prisma result casts.** `buildEntitySchema.ts` gained `buildResultSchema`, reused by all four `fetchFiltered*.ts` in place of `result as Spell[]` (and `magicitems`' hand-rolled `attuned === true` coercion). It validates the same field shape as a create payload plus `id`, but nullable DB columns (`spells.concentration` is `NULL` on 357 of 361 live rows, despite the interface declaring it required) fall back to the field's declared `defaultValue` instead of failing — verified against the real database, not just seed data. A genuine type mismatch still throws a `DatabaseError` naming the operation, with the Zod error as `cause`.

**Tests (+13):** `env.test.ts`, `poiSchema.test.ts`, `usePOIManager.test.ts` (discards an invalid category, tolerates non-array storage), `worldGeoJson.test.ts`, `search/route.test.ts` and `[id]/route.test.ts` (malformed file → empty list / 500, not a crash), and `buildResultSchema` cases added to `buildEntitySchema.test.ts` (null → default, drifted type rejected, missing id rejected) plus a `fetchFilteredSpells.test.ts` proving the wiring end to end.

**Not done:** the response.json() cast in `MapMain.tsx`'s `handleCountrySelect` (`as GeoJSON.Feature`) — that response comes from `/api/countries/[id]`, which this item already validates server-side, so a second client-side check would be redundant. Left as-is.

The original description follows.

---

### TD-02 (original) 🔴 No input validation at any trust boundary

**Where:** `app/lib/data/*/create*.ts`, `app/lib/data/*/update*.ts`, `app/lib/config/pageMetaFields.ts`, plus the boundaries listed below

Every `PageMeta` entry declares a Zod `validator`. Grep confirms **it is never read**. Mutations destructure the incoming object and hand it to Prisma:

```ts
export default async function createSpell(formData: Spell) {
  const { nome, descrizione, livello /* … */ } = formData;
  await prisma.spells.create({ data: { nome, descrizione, livello /* … */ } });
}
```

Nothing checks that `livello` is an integer in range, that `nome` is non-empty, or that `classi` contains valid class IDs. Prisma provides type safety at compile time only — the runtime payload comes from a client and is untrusted.

Also note the stray no-op statement `SpellMetaField;` on its own line in `createSpell.ts`.

#### Every trust boundary, audited

Mutations are the urgent case, but they are not the only place untrusted data enters the system. The full inventory:

| #   | Boundary                  | Where                                                     | Today                                                                                                                                                                                                                                                 | Priority |
| --- | ------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| 1   | Create / update payloads  | `app/lib/data/*/create*.ts`, `update*.ts`                 | Nothing. Straight into Prisma.                                                                                                                                                                                                                        | 🔴       |
| 2   | Route handler path params | `app/api/*/[id]/route.ts`                                 | `parseInt(params.id)` — `NaN` on garbage input, passed to Prisma unchecked                                                                                                                                                                            | 🔴       |
| 3   | Environment variables     | `app/lib/connections/prisma.ts`, `app/seed/prismaSeed.ts` | `process.env.DATABASE_URL!` — non-null assertion. A missing var fails at an unrelated call site with an opaque error. TD-06 removed the `POSTGRES_URL` call sites along with the raw driver, so `DATABASE_URL` is the only variable left to validate. | 🟠       |
| 4   | Search params             | `app/lib/data/validateParams.ts`                          | ✅ Zod, but `.parse()` throws rather than returning a result, and the return type is cast                                                                                                                                                             | 🟠       |
| 5   | `localStorage` POIs       | `app/modules/maps/hooks/usePOIManager.ts:40`              | `JSON.parse(stored) as POI[]` — a cast, not a check. Hand-edited or stale storage crashes the map.                                                                                                                                                    | 🟠       |
| 6   | GeoJSON files             | `app/api/countries/**`, `WorldMap.tsx`, `MapMain.tsx`     | `JSON.parse(fileContents) as GeoJSONData`                                                                                                                                                                                                             | 🟡       |
| 7   | Prisma results            | `fetchFilteredSpells.ts:29`, `fetchFilteredPng.ts:27`     | `result as Spell[]` — masks any schema/interface drift                                                                                                                                                                                                | 🟡       |

Items 5 and 7 are the instructive ones: `as` is not validation. It silences the compiler and changes nothing at runtime. Every `as` in the table is a place where the code asserts a shape it has not checked.

**Fix**

1. Build a schema per `PageType` by composing the `validator` fields already declared in `pagesConfig`: `buildSchema(PageType.Spell) → z.object({...})`.
2. Call `safeParse` at the top of each mutation; return a typed `{ ok: false, errors }` result on failure.
3. Surface field-level errors in `PageForm` via `useActionState`.
4. Validate route params: `z.coerce.number().int().positive().safeParse(params.id)` → 400 on failure, not a `NaN` query.
5. Add `app/lib/config/env.ts` — one Zod schema for the environment, parsed once at startup. Replaces every `process.env.X!`. A missing variable then fails immediately with a message naming it.
6. Replace the `as` casts at boundaries 5, 6 and 7 with `safeParse`. For POIs, discard invalid entries and warn rather than throwing — corrupt storage should not break the map.
7. Remove the `SpellMetaField;` no-op in `createSpell.ts`.

Steps 1–4 belong to Phase 1. Steps 5–6 can follow in Phase 2 without blocking anything.

**Done when:** submitting an invalid payload returns structured field errors instead of writing to the database, a malformed `:id` returns 400, a missing env var fails at startup with a named message, and each is covered by a test.

---

### TD-03 ✅ Test suite does not run — **DONE (2026-07-22)**

**Outcome:** migrated to Vitest. `pnpm test` runs **27 tests in ~1.5s** — comfortably inside the 10s exit criterion — and CI enforces it with a coverage ratchet.

The suite grew from 4 real tests to 27. The 18 new ones cover `getQuery`, which `TESTING.md` §3 calls the highest-value unit tests available here: it is a pure function from `(searchParams, enabledMeta)` to a Prisma query, and the single place where a wrong field type silently produces a filter that stops filtering.

**They were mutation-tested rather than trusted.** All 18 passed on first run, which proves nothing on its own, so `getQuery` was deliberately broken three ways and the suite re-run:

| Mutation                              | Tests failed |
| ------------------------------------- | ------------ |
| `hasSome` → equality for array fields | 1            |
| `skip` off-by-one                     | 5            |
| `mode: "insensitive"` dropped         | 2            |

`generatePwdHash.test.ts` was rewritten, not ported: the old version asserted a hardcoded bcrypt digest, comparing an unawaited Promise to a string, and could not have passed even awaited, because bcrypt salts randomly. It now asserts the properties the function must hold.

**What this did not do:** no integration tests against Postgres, no Playwright. Both are scoped in `TESTING.md` and neither is started. The integration layer arrives with TD-01 and TD-02 — which is exactly why this item came first. See `TESTING.md` §4 for the four deliberate deviations from the written migration plan.

---

### TD-03 (original description) 🔴 Test suite does not run

**Where:** `jest.config.ts`, `jest.setup.ts`, `__test__/`

> **Correction (2026-07-22, during TD-06):** the claim below that `npx jest` fails to start is **no longer accurate**. It runs, collecting 5 suites: 4 pass, 1 fails. The failure is `__test__/utils/generatePwdHash.test.ts`, which asserts `hashPassword("123456")` equals a hardcoded bcrypt hash — it compares an unawaited `Promise` against a string, and even awaited it could not pass, because bcrypt salts are random. Verified pre-existing on `main`. The rest of this item still stands; re-measure before starting it.

`npx jest` fails immediately: `Module <rootDir>/jest.setup.ts in the setupFilesAfterEnv option was not found`, despite the file existing. Beyond that:

- `testEnvironment: "jest-environment-node"` — but the suite uses Testing Library and renders React components, which needs `jsdom`.
- `collectCoverage: true` is on for every run, slowing the default loop.
- The config file is the unedited Jest scaffold: ~150 lines of commented-out defaults around ~10 real settings.
- `__test__/utils/createEmptyArraytest..ts` has a malformed filename (double dot, `test` not separated) so it is never collected.
- Real coverage is 3 trivial util tests plus one dashboard snapshot.

**Decision:** migrate to Vitest rather than repair Jest — see [ADR-0002](./adr/0002-testing-stack.md). Vitest removes the Babel config entirely, runs natively on ESM/TS, and is materially faster.

**Fix:** follow [`TESTING.md`](./TESTING.md) §Migration.

**Done when:** `npm test` runs green in under 10 seconds and CI enforces it.

---

### TD-04 ✅ TypeScript errors — **DONE (2026-07-22)**

**Outcome:** `pnpm typecheck` exits **0**, down from 19 errors. `strict: true` now does real work.

**One trap worth knowing, found while closing this.** Four of the nine errors surfaced only through Next's generated `.next/types/validator.ts`. That directory does not exist in a fresh checkout — so a bare `tsc --noEmit` in CI would have passed _vacuously_, silently skipping every route-handler signature, including the four broken ones this item existed to fix. The `typecheck` script is therefore `next typegen && tsc --noEmit`, not `tsc --noEmit`. Do not "simplify" it.

How each group was fixed:

- **Route handlers (4).** `context: { params: Promise<{ id: string }> }`, reading `await context.params`. Runtime behaviour unchanged — the code already awaited.
- **`auth.config.ts` (3).** `import type { NextAuthConfig }` (named, not default) with `satisfies NextAuthConfig`, which also resolved the two implicit-`any` callback params. The never-read `isOnDashboard` / `isApiRoute` locals went with them, and the callback body reduced to `!!auth?.user` — the same value it already returned. **The security hole is untouched:** route-based branching and the missing API guards remain TD-01's.
- **`admin/spells/page.tsx` (1).** The page awaited `props.searchParams` for itself but passed the unresolved Promise to `<SpellList>`. It now passes the awaited object. No runtime change: every `fetchFilteredX` awaits its argument defensively, which is why the three sibling pages doing the same thing never failed — they type the prop as `Promise<ListItem>`. That inconsistency is real but cosmetic, and belongs to TD-09.
- **`validateParams.ts` (1).** Left as a single documented `as SearchParams`. The schema shape is assembled from runtime keys, so Zod can only infer `Record<string, unknown>`; proving the real value type needs TD-08's typed metadata keys. The assertion carries an inline comment naming TD-08 as the place to delete it.

The original breakdown, for reference:

| Count | Location                                     | Error                                                                                                                                                                                                                                                                                                 |
| ----- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 4     | `app/api/*/[id]/route.ts`                    | `{ params }: { params: { id: string } }` — in Next 15+, `params` is a `Promise`. The code already `await`s it but types it wrong. Fix: `context: { params: Promise<{ id: string }> }`. Surfaces via the generated `.next/types/validator.ts`, so regenerate with `npx next typegen` before measuring. |
| 3     | `auth.config.ts`                             | `import type NextAuthConfig from "next-auth"` imports the default export as a type. Should be `import type { NextAuthConfig } from "next-auth"` with `satisfies NextAuthConfig`. This also causes the two implicit-`any` errors on the `authorized` callback params.                                  |
| 2     | `validateParams.ts`, `admin/spells/page.tsx` | `Record<string, unknown>` vs `SearchParams`; `Promise<…>` passed where `SearchParams` expected. Async `searchParams` in Next 15+.                                                                                                                                                                     |

Cleared by TD-06: 6 errors from `Header.tsx` / `ItemMeta.tsx` / `NotificationBar.tsx` (imports of modules that do not exist here), 2 from the dead `app/ui/forms/{PngForm,SpellForm}.tsx`, 1 from `app/lib/utils.ts`'s `Revenue` import, and 1 revealed-then-fixed `ItemMeta` prop mismatch.

**Fix:** work top to bottom. The `typecheck` script now exists; wiring it into CI is TD-05.

**Note:** `next build` currently fails for an unrelated reason — the `webpack` hook in `next.config.ts` conflicts with Turbopack being default in Next 16. That is TD-18, and it blocks the `build` step of CI.

**Done when:** `npm run typecheck` exits 0 and CI enforces it.

---

### TD-05 ✅ No lint config, no formatter, no CI — **DONE (2026-07-22)**

**Outcome:** `pnpm lint`, `pnpm format:check` and `pnpm typecheck` all exit 0, and the CI workflow executes for the first time since it was committed. It had never passed a single run: the `static` job died on `prisma generate` for a missing `DATABASE_URL`, and `test:coverage` / `format:check` / a lint config did not exist.

Two things this turned up immediately, which is the argument for doing it at all:

- **A real bug.** `app/lib/utils/data/setSearchParams.ts` was the codebase's only `rules-of-hooks` violation and could never have executed — a hook called at module top level, two more hooks inside its callback, and `useRouter` imported from `next/router`, the Pages Router API. Nothing imported it. Deleted.
- **A latent hazard.** `app/lib/definitions/interfaces/pages/SearchParams.ts` declares its interface without exporting it. A `.ts` file with no import or export is a _global script_, not a module — so `SearchParams` is an ambient global visible everywhere, which is why `SpellList.tsx` uses it without importing it. Filed under TD-22.

**Severity policy, and why it is not a climbdown.** Type-aware linting reports 293 findings on the existing code. Rules the codebase currently violates are set to `warn`; every other rule stays `error`. `pnpm lint` therefore exits 0, so the CI gate can be green — while errors still block any _new_ instance of a class of problem. The alternative, shipping a gate that is red on arrival, trains everyone to scroll past it. Each downgraded rule carries a comment naming its owning item, and the backlog is TD-22.

---

### TD-05 (original description)

There is no `eslint.config.mjs` or `.eslintrc`, so `next lint` has nothing to run — and `next lint` is deprecated in Next 16 in favour of the ESLint CLI. There is no Prettier config, and indentation is mixed 2-space and 4-space across files (`app/api/countries/**` is 4-space, everything else 2-space).

There is no `.github/` directory: nothing verifies a commit.

**Fix**

1. `eslint.config.mjs` with flat config: `eslint-config-next`, `@typescript-eslint` recommended-type-checked, `eslint-plugin-jsx-a11y`.
2. `.prettierrc` + `.prettierignore`; run `prettier --write .` once as a single formatting-only commit so it does not pollute future diffs.
3. `.github/workflows/ci.yml` running lint → typecheck → unit tests → build → E2E. Already scaffolded in this repo.
4. Optionally `lint-staged` + `husky` for a pre-commit pass.

---

### TD-06 ✅ Dead code and tutorial leftovers — **DONE (2026-07-22)**

**Outcome:** `tsc --noEmit` went from **19 errors to 9**, and no file references a non-existent module. The 9 remaining are exactly TD-04's residue (4× route-handler `params`, 2× `SearchParams`, 3× `auth.config.ts`).

Two findings worth carrying forward:

- **The `ItemMeta` instruction below was wrong.** Pointing the import at `PrimitiveValue` surfaced 9 previously-masked errors in `SpellCard` and `DeityCard`: `ItemMeta` renders `{value}` into JSX and is always fed the output of a `PageMeta.getDatum`, which is declared `string | ReactNode` (see `renderRichText.tsx`, which returns a `<div>`). `PrimitiveValue` is simply the wrong type for that prop; it was typed as `ReactNode` instead. The broken import had been hiding the mismatch by degrading the prop to `any`.
- **TD-03's premise is stale.** `npx jest` does _not_ fail to start — it runs 5 suites, of which 1 fails (`generatePwdHash.test.ts` compares an unawaited Promise against a fixed bcrypt hash, which cannot pass; bcrypt salts are random). Verified pre-existing on `main`. Re-scope TD-03 before starting it.

**The Prisma swap was verified by hand before merge.** Commit `3efca76` states that the move of `getUser` and `fetchCardData` off the raw `postgres` driver was _not_ checked against a live database, because none was reachable at the time. It has since been: login succeeds and the dashboard counters render against a real Postgres. That gap is closed — the commit message is left as written, since it was accurate when authored.

The project was scaffolded from the Next.js Learn dashboard tutorial and the scaffolding was never removed. A reviewer opening `app/lib/utils.ts` finds `formatCurrency`, `generateYAxis` and an import of a `Revenue` type in a D&D app — this reads as unfinished work.

**Delete:**

| File                                    | Reason                                                                               |
| --------------------------------------- | ------------------------------------------------------------------------------------ |
| `app/ui/components/Header.tsx`          | Imports `react-router-dom` (not a dependency). Nothing imports it.                   |
| `app/ui/components/NotificationBar.tsx` | Imports three `@wordpress/*` packages that are not dependencies. Nothing imports it. |
| `app/ui/forms/PngForm.tsx`              | Superseded by `app/ui/png/PngForm.tsx`, which is the one actually imported.          |
| `app/ui/forms/SpellForm.tsx`            | Superseded by `app/ui/spells/SpellForm.tsx`.                                         |

**Clean up:**

- ✅ `app/lib/utils.ts` — deleted. Only `generatePagination` was still used (by `app/ui/components/pagination.tsx`); it moved to `app/lib/utils/data/generatePagination.ts`, matching the one-concept-per-file convention and removing the `utils.ts` / `utils/` ambiguity.
- ✅ `app/ui/components/ItemMeta.tsx` — `value` is now typed `ReactNode`, not `PrimitiveValue` (see the note above). **Not deleted**: it is imported by `DeityCard` and `SpellCard`.
- ✅ `app/lib/connections/sql.ts` (unreferenced) deleted; `auth.ts` `getUser` and `fetchCardData` now go through Prisma. `app/lib/data.ts` — another raw-driver tutorial leftover sitting beside `app/lib/data/` — became `app/lib/data/fetchCardData.ts`. The `postgres` package is uninstalled, which also retires the duplicate `POSTGRES_URL` env var (`DATABASE_URL` is now the only connection string; README updated). `pg` stays — `@prisma/adapter-pg` needs it.
- ✅ `createSpell.ts` — stray `SpellMetaField;` statement and its now-unused import removed.
- ✅ `@wordpress/html-entities` was unused — uninstalled.

**Done when:** `tsc --noEmit` error count drops by roughly half and no file references a non-existent module. ✅ Both met.

---

### TD-07 ✅ Unpinned framework versions and two lockfiles — **DONE (2026-07-22)**

**Outcome:** builds are reproducible and there is exactly one package manager.

- `next`, `react` and `react-dom` are pinned to the exact versions that were already resolved — **16.2.11 / 19.2.8 / 19.2.8**. A fresh clone can no longer pull a new major and fail in front of a reviewer.
- `package-lock.json` is deleted; pnpm is the only manager. `packageManager: "pnpm@10.23.0"` and `engines: { node: ">=22" }` are declared. (Raised to `>=24` by [[TD-34]] on 2026-07-31 — this line records what TD-07 set, not the current value.)
- **CI's pnpm version is no longer hardcoded.** It was pinned to `9` while local development ran `10.23.0` — the two could drift silently. `pnpm/action-setup` now reads the `packageManager` field, so CI and a developer machine install with provably the same tool. (No breakage had occurred: pnpm 10 writes `lockfileVersion: '9.0'`, which pnpm 9 still reads.)
- The README is pnpm-only and gains a Requirements section. Its `AUTH_SECRET=your-sercret-key` typo is fixed while in those lines; the full portfolio rewrite stays TD-17.

**Verified:** `node_modules` deleted, `pnpm install --frozen-lockfile` from scratch, then typecheck / lint / format / 111 tests / build all green.

The original description follows.

---

### TD-07 (original) 🟠 Unpinned framework versions and two lockfiles

`package.json` has `"next": "latest"`, `"react": "latest"`, `"react-dom": "latest"`. Builds are not reproducible: a fresh `npm install` in six months may pull a major version and break the app. For a portfolio project this is the kind of thing that makes a clone-and-run fail in front of a reviewer.

Both `package-lock.json` and `pnpm-lock.yaml` are committed, and the README mixes `npm install` / `npm run db:seed` with `pnpm prisma generate`.

**Fix**

1. Pin `next`, `react`, `react-dom` to the exact resolved versions currently in the lockfile.
2. Pick one package manager. Given `pnpm.onlyBuiltDependencies` is already configured in `package.json`, pnpm is the better fit. Delete `package-lock.json`, add `"packageManager"` to `package.json`, and make the README consistent.
3. Add an `engines` field for the Node version.

---

### TD-16 🟢 Formatting and repo hygiene

Mixed indentation (`app/api/countries/**` is 4-space, the rest 2-space) and no formatter. Folded into TD-05 in practice; listed separately so it is not forgotten.

A `.DS_Store` exists on disk at the repo root but is **not** tracked — `.gitignore` is doing its job. Nothing to fix.

Also: the migration folder is named `20251126152855_resetio` — rename future migrations descriptively (`add_timestamps`, `add_name_indexes`). That same migration has also drifted from the schema — see **TD-23**.

---

### TD-17 ✅ README does not match reality — **DONE (2026-07-22)**

**Outcome:** rewritten as a portfolio README — pitch, feature list, the metadata layer explained with real code, a stack table that gives a _reason_ per choice, a working quickstart, an architecture map linking into `docs/`, a testing section and a status table.

Every factual claim was verified against the repo rather than asserted: the 41 metadata fields, six ADRs, 25 debt items, four DELETE endpoints, and that every command it lists exists in `package.json`. Internal links are checked. The quickstart's `db push` path was run — Prisma reports the schema already in sync — and the seed was confirmed idempotent (its records carry explicit ids, so re-running skips rather than duplicates).

**Deliberately honest rather than flattering:** it states 18% coverage as low, says the E2E suite is specified but not written, and points at `TECH_DEBT.md` as the list of what is known to be wrong. A portfolio README that hides those is worse than one that owns them.

**No screenshots, deliberately, at the time.** The UI had not been touched yet — correctness work came first — so screenshots would have advertised a raw interface and dated immediately. Rather than leave placeholders that read as an oversight, the README stated the sequencing outright. Also removed `public/hero-{desktop,mobile}.png` — 600 KB of unreferenced Next.js-tutorial images that TD-06 missed.

**Screenshots added 2026-08-01** (ROADMAP Phase 2, item 14), once the bilingual UI (TD-21) and accessibility pass (TD-15) had actually landed: a filtered spell list and the interactive map, captured with Playwright against the seeded dataset. Taking the map screenshot surfaced a real bug — see TD-34.

The original description follows.

---

### TD-17 (original) 🟢 README does not match reality

The README mixes `npm` and `pnpm`, does not mention the Vitest/Playwright commands, has a typo in the env template (`AUTH_SECRET=your-sercret-key`), and — most importantly for a portfolio — contains no screenshots, no feature list, no live demo link, and no explanation of the metadata architecture that makes the project interesting.

**Fix:** rewrite as a portfolio README: one-paragraph pitch, screenshot or GIF of the map and a list page, feature list, tech stack with rationale, quickstart, architecture summary linking to `docs/`, testing section, roadmap.

---

## Phase 2 — Quality and maintainability

### TD-08 ◑ Loose typing in the metadata and query layer — **step 1 DONE (2026-07-22)**

**Done: `PageMeta` is a discriminated union on `fieldType`** (`app/lib/definitions/interfaces/meta/PageMeta.ts`). `defaultValue` and `validator` are now correlated with it, so `fieldType: FieldType.array` with `validator: z.string()` no longer compiles. Both `any`s in the interface are gone.

Turning it on surfaced four genuine defects, none of which any test would have caught:

1. **Eight deity fields declared `fieldType: integer` with `defaultValue: ""`.** An untouched select therefore submitted an empty string where a number was declared; with TD-02's validation live, `z.coerce.number()` turns that into `0`. They now default to their own first option, the pattern `colore` already used in the same file. **This changes what a new deity form starts with** — the intended behaviour, but a behaviour change.

   **Audited, and the stored data is clean.** `0` is a _declared option value_ in all eight fields, so a zero is a legal choice rather than a corrupted write, and a check of every `deities` row found no value outside its field's options. No repair or migration is needed. The defect was that the form silently landed on whichever option happens to be `0` instead of a deliberate first choice — a semantics problem, not a data-integrity one. An earlier note here claimed it "silently stored 0" as though that were corruption; that overstated it.

2. **Two call sites passed the wrong type to `getDatum`'s second parameter.** Both implementations take a boolean flag; the callers passed `"colorClass"` and `{ useShortLabel: true }`. They worked only because both are truthy — `{ useShortLabel: false }` would have been truthy too and silently done the opposite.
3. **`pageMetaFields.value` was dead tutorial scaffolding** — `fieldType: string` with a numeric coercion validator and a _"Please enter an amount greater than $0"_ message. Unreferenced; deleted.
4. **`SelectOption.value` was always `string | number`**, so an integer field could not derive its default from its own options without widening. It is now generic (`SelectOption<number>`), with the old annotation still valid by default.

**Steps 2 and 3 done (2026-07-22).** `MetaConfigKey` was `keyof typeof pageMetaFields` over a `Record<string, PageMeta>` — which is just `string`. Every registry annotation is now `satisfies` instead, so the keys survive inference, and `MetaConfigKey` is the union of the real field names.

One subtlety made it work. Domain metas key their entries by enum member (`[SpellMetaField.livello]`), so a bare `keyof` yields _enum member_ types, and string enums are nominal: `PatronoMetaField.allineamento` and `PngMetaField.allineamento` are different types despite both being `"allineamento"`. `MetaConfigKey` therefore collapses them with a template literal, `` `${keyof typeof pageMetaFields}` ``, which accepts either enum member and a plain string alike.

What that bought:

- **`pagesConfig` is fixed and compiler-verified.** It now holds _keys_, not values, so the nine camelCase references that silently resolved to `undefined` are gone — the compiler rejected each one by name.
- **The TD-02 workaround is deleted.** `buildEntitySchema` no longer carries its own duplicate field list; it reads `pagesConfig`.
- **More untruthful declarations surfaced.** `tempodilancio`, `gittata`, `durata` and `tirosalvezza` are string fields whose `getDatum` was declared `(datum: number)`; `circolo`, `classi` and `sottoclassi` receive the whole array, not one element. All corrected to what they actually take.
- **`usePageManager` demanded all 39 fields.** Each domain supplies only its own, so its record is `Partial` now — which in turn surfaced [[TD-26]].

Warnings fell 274 → **256**.

**Step 3 (query layer typed):** `getQuery` is generic over the Prisma where type (`getQuery<Prisma.spellsWhereInput>(…)`), with `whereClause` / `orderBy` typed via `app/lib/definitions/types/QueryClauses.ts`; `validateParams` takes `RawSearchParams` and its `zodConfig` is `Record<FieldType, ZodTypeAny>`; `getItemsCount` takes a typed `Countable` count delegate instead of `ListItem` (`{[k]: any}`). The `fetchFiltered*` / `getXCount` wrappers pass the Prisma where type through and drop a no-op `await`. Warnings **256 → 211** (−45). Verified the queries still run against a real database (name filter and counts unchanged).

**Two things fixed on the way here.** `SearchParams` (`app/lib/definitions/interfaces/pages/SearchParams.ts`) had no `export`, so it was an ambient global six files used without importing — the finding filed in TD-22. It now exports and is imported explicitly, and gained the index signature it always needed (filter controls add a param per field). And the `sottoclassi` removal's sibling: nothing new, just noted the Promise-vs-object inconsistency in the page layer is real and stays TD-09's — the wrappers now type their input as `RawSearchParams | Promise<RawSearchParams>` and await once, which is honest rather than a fix.

**Step 4 done (2026-07-27): `no-explicit-any` is an `error`.** The count reached zero, so CLAUDE.md rule 3 is enforced by the linter now instead of by good intentions.

The last six lived in five foundational files, and none was a local shortcut — each was a type that switched checking off for everything downstream:

| File                | Was                                | Now                           |
| ------------------- | ---------------------------------- | ----------------------------- |
| `ListItem`          | `[key: string]: any`               | `unknown`                     |
| `FormField`         | `value: any`, `onChange: (v: any)` | `MetaValue`                   |
| `isValidDataArray`  | narrows to `any[]`                 | `unknown[]`                   |
| `controlComponents` | `ComponentType<any>`               | `ComponentType<ControlProps>` |
| `sortByField`       | `sortedValues: any[]`              | `PrimitiveValue[]`            |

**`ListItem` was the interesting one.** Switching it to `unknown` produced 17 errors in 8 files, and the root cause is worth knowing: a TypeScript **interface** gets no implicit index signature, so `Spell` does not satisfy `Record<string, unknown>` — while `{[k: string]: any}` accepted anything. The generic constraints became `T extends object`, with one documented narrowing (`readField`) where the hook genuinely reads a field by a runtime key.

**`controlComponents` needed the four controls to agree.** They wanted `string`, `boolean` and `SelectValueType` respectively, which is why the registry was `any`. They all take `MetaValue` and narrow it themselves now — which they were already doing at runtime: `CheckboxInput` compared `value === true` defensively, `Select` already handled being handed an array.

**Warnings fell 119 → 89** as a side effect: typing the control layer also removed `no-unsafe-function-type` and much of the `no-unsafe-*` family around it. The remaining 89 are TD-22's, concentrated in the maps module.

**One piece of unwired scaffolding got a type rather than a deletion.** `SelectButtonery.itemStats` is optional, no caller has ever passed it, and its shape (`partial[value]`, `filtered[value]`) matched nothing. Per "unused is not dead" it stays, now as `FilterOptionStats` — so whoever wires it has the shape the component expects instead of reverse-engineering it from index expressions.

**Also worth folding into step 2, both found here:**

- **`getDatum`'s second parameter is one boolean meaning different things per field** — `useShortLabel` on `livello`, `useColorCode` on `colore`. A flag whose meaning depends on which field you are calling is what let two call sites pass a string and an object without complaint. A named option object, or a per-variant signature, would make it say what it does.
- **Only six of the nineteen numeric option lists were retyped** to `SelectOption<number>[]` — the ones whose fields needed it. The remaining thirteen still widen to `string | number` for no reason. Cosmetic, but it is the kind of half-applied change that reads as an oversight later.

**Correcting an estimate I gave earlier:** I predicted the union would dissolve roughly 170 of the 282 lint warnings. It removed **8** (282 → 274). The `no-unsafe-*` family does not live in the metadata declarations — it is in `getQuery`, `validateParams`, `getItemsCount` and, most of all, 48 warnings across the four domain forms, which come from the loosely-typed page-manager hooks and are as much **TD-09**'s to fix as this item's. The big reduction is real but it belongs to steps 2–3 plus the hook collapse, not to step 1.

The original description follows.

---

### TD-08 (original) 🟠 Loose typing in the metadata and query layer

**Where:** `app/lib/definitions/interfaces/meta/PageMeta.ts`, `app/lib/data/getQuery.ts`, `validateParams.ts`

**28 occurrences of `any` across 17 files** (the linter's count via `no-explicit-any`; the original audit's "16 across 6" looked only at the metadata/query core and missed the per-domain `fetchFiltered*` / `getXCount` functions, `ListItem`, `FormField` and `controlComponents`). They are concentrated in exactly the layer that most needs type safety:

```ts
const paramValidator: Record<FieldType, (aValue: any) => boolean> = { … };
export default function getQuery(searchParams: Record<string, any>, …) {
  const whereClause: any = {};
  const orderBy: any[] = [];
```

`whereClause: any` means a typo in a field name produces a runtime Prisma error rather than a compile error. `PageMeta` is similarly loose: `fieldType`, `validator` and `getDatum` are not correlated, so `fieldType: FieldType.array` with `validator: z.string()` type-checks.

**Also in scope: `pagesConfig` is dead and broken.** Nothing imports it, and nine of its entries are `undefined` at runtime because it accesses camelCase properties (`pageMetaFields.tempoDiLancio`) where the keys are lowercase (`tempodilancio`). Compounding it, each `PageMeta.metaField` is camelCase while the registry key, payload key and DB column are lowercase — so the one string meant to name a field cannot be used to look it up. TD-02 worked around this with its own key list; this item should make `pagesConfig` correct and make `metaField` agree with its key, then delete the workaround.

**Fix**

1. Make `PageMeta` a discriminated union on `fieldType`, correlating `defaultValue`, `validator`, `options` and `getDatum`.
2. Type `whereClause` as `Prisma.spellsWhereInput | Prisma.pngWhereInput | …` via a generic parameter on `getQuery`.
3. Replace `Record<string, any>` search params with the `SearchParams` type that already exists.
4. Add `@typescript-eslint/no-explicit-any` as an error once the count reaches zero.

This is the highest-signal item for a technical reviewer: it turns a clever-but-untyped abstraction into a clever-and-type-safe one.

---

### TD-09 ✅ Duplicated per-domain components — **DONE (2026-07-27)**

Delivered in three parts, one PR each, because together they were ~1.300 lines and unreviewable:

| Part          | Removed                                                           | Replaced by                           |
| ------------- | ----------------------------------------------------------------- | ------------------------------------- |
| Lists         | `SpellList`, `PngList`, `DeityList`, `MagicItemsList` — 444 lines | `EntityList` + `listConfig`           |
| Page managers | four hooks, 421 lines                                             | `usePageManager` + `formFields`       |
| Forms         | four ~60-line shells                                              | `EntityForm`; layouts stay per-domain |

**The layout deliberately stays per-domain.** This item says to keep a per-domain component only where the domain genuinely differs, and the field arrangement is exactly that. Encoding it as configuration would move CSS into data. What was removed is the boilerplate around it: state, submit, error handling, title, buttons.

**The duplication had already cost real defects**, all found while collapsing it: three in the deities list alone (a column reading the wrong field through the wrong metadata, a missing header, an empty message naming the wrong domain), a mount effect silently filtering the spell list ([[TD-27]]), a page manager mutating a value returned by a hook, and two prop names for the same thing.

**Sequencing note:** this ran before TD-19 rather than after, which the execution order suggested. The real constraint was TD-08 (done), and going first shrank the surface TD-19 has to rename.

The original description follows.

---

### TD-09 (original) 🟠 Duplicated per-domain components

`app/ui/{spells,png,deities,magicitems}/` each contain a `XxxCard`, `XxxList`, `XxxLibrary` and `XxxForm` that are roughly 80% identical — same structure, same sorting header, same pagination, differing only in which fields they read. The same duplication exists in `app/lib/hooks/{spells,png,deities,magicitems}/useXxxPageManager.ts`.

Since the metadata layer already knows every field of every domain, this duplication is unnecessary by construction.

**Fix**

1. Extract `<EntityList meta={pagesConfig[pageType]} items={…} />` and `<EntityCard>`.
2. Collapse the four page-manager hooks into `usePageManager(pageType)`.
3. Keep a per-domain component only where the domain genuinely differs.

**Sequencing:** do this _after_ TD-08. Refactoring against `any` types means the compiler cannot help you; refactoring against a discriminated union means it catches nearly every mistake.

---

### TD-10 ✅ Notification system is a stub — **DONE (2026-07-27)**

**The bug was the conflation, not the missing branch.** `sendNotification` took a `channel` of `"console" | "snackbar"`, implemented only `console`, and was called from both server and client code. On the server a "notification" reached a terminal while the user saw nothing — a function named after a UI affordance it never had.

Two audiences, two functions:

- **`notify.ts`** (client) raises a sonner toast. `<Toaster />` is mounted once in the root layout — **sonner has been a dependency all along with nothing rendering it.**
- **`logServerIssue`** (server) writes to the console and does not pretend otherwise. `auth.ts` and `actions.ts` use it for a rejected sign-in, where the user already learns the outcome from what `authenticate()` returns to the form; `getQuery` uses it for a metadata key that does not resolve, which is a programming error nobody can act on from the UI.

**The vendored Toaster was deliberately not reused.** `app/modules/maps/components/ui/sonner.tsx` styles itself from CSS variables — `--popover`, `--popover-foreground`, `--border`, `--radius` — referenced there and **defined nowhere in this project**. It came with the maps module and expects a shadcn theme that was never installed, so at app level it would render toasts with empty colours. It also calls `useTheme()` with no ThemeProvider mounted. The project-level one is fifteen lines and uses `richColors`.

**This closes TD-13's last step.** `DeleteButton`'s two `alert()` calls are toasts, and a successful delete now says so rather than only refreshing the list. No `alert()` remains in the codebase.

**Verified through the UI**, not just by unit test: a throwaway record deleted from the admin list produced a green toast reading "ZZZ Toast Test eliminato", bottom right, with the list refreshing behind it.

**Also fixed while in the root layout:** the page title was still the tutorial's. Every tab in the app read _"… | Acme Dashboard"_, with a description advertising "The official Next.js Learn Dashboard" and a `metadataBase` pointing at `next-learn-dashboard.vercel.sh`. Separate commit.

The original description follows.

---

### TD-10 (original) 🟠 Notification system is a stub

`app/lib/actions/notifications/sendNotification.ts` accepts a `channel` of `"console" | "snackbar"` but only implements `console` — the `snackbar` branch does not exist. Worse, it is called from server-side code (`auth.ts` on invalid credentials, `getQuery.ts` on a missing meta field) where `console.log` goes to the server terminal and the user sees nothing.

`sonner` is already a dependency and is wired up in `app/modules/maps/components/ui/sonner.tsx` — the toast infrastructure exists but is only used inside the maps module.

**Fix:** promote the Sonner `<Toaster />` to the root layout, implement the `snackbar` channel, and separate server-side logging from client-facing notifications. They are different concerns currently conflated in one function.

---

### TD-11 ◑ Schema gaps — **timestamps and indexes DONE (2026-07-26)**

**Done:** `prisma/migrations/20260726100000_add_timestamps_and_name_indexes/`.

- `createdAt @default(now())` and `updatedAt @updatedAt` on all five models. `updatedAt` is added with a database default so existing rows backfill, then the default is dropped — `@updatedAt` carries none, and leaving one behind is drift that `prisma migrate diff` reports as `default changed from Some(Now) to None`. Found exactly that way.
- `@@index([nome])` on `deities`, `magicitems`, `png`, `spells`. `users` is excluded: it is queried by `email`, already unique and therefore already indexed.
- **`spells.sottoclassi` dropped** — the orphan TD-26 left behind. Verified empty twice before writing the statement: zero populated rows in the development database, and zero in all 361 rows of the DM's real spell library.

**Written by hand, not generated.** `prisma migrate dev` would have detected the `db push`-built development database as drift and offered to reset it. Verified the way TD-23 was: replay all three migrations onto a throwaway database, seed, and confirm `prisma migrate diff` reports no difference. Applying it to the development database needed the same care — `prisma db push` refused (it cannot add a required `updatedAt` to tables with rows and suggested `--force-reset`, which destroys everything), so the migration SQL was applied directly. Data intact, `migrate diff` clean.

**Still open in this item:** relations, ownership/`campaignId`, and promoting lookup arrays to tables. Those are Phase 3 and unchanged by this.

---

### TD-11 (original) 🟡 Schema gaps

- No `createdAt` / `updatedAt` on any model. No audit trail, and "recently added" views are impossible.
- No `@@index`. Every list query filters and sorts on `nome` with a sequential scan.
- No relations. `fazione`, `luogo`, `allineamento`, `classe` are bare `Int`s indexing into hardcoded TypeScript arrays — reorder an array and every existing row silently changes meaning.
- No ownership. Records belong to no user and no campaign, which blocks the multi-campaign feature.
- `magicitems` has no `nome` uniqueness constraint; `getQuery` sorts by `nome` on all domains.

**Fix (incremental, in this order)**

1. Add `createdAt @default(now())` and `updatedAt @updatedAt` to all five models.
2. Add `@@index([nome])` to `deities`, `magicitems`, `png`, `spells`.
3. Later, when multi-campaign lands: introduce a `Campaign` model and a `campaignId` foreign key.
4. Consider promoting the most stable lookup arrays (`fazioni`, `luoghi`) to real tables with foreign keys.

---

### TD-12 ✅ Pagination reads the table twice with divergent queries — **DONE (2026-07-27)**

**The drift this item predicted had already happened, and it was reachable.** `fetchFilteredX` and `getXCount` each carried their own copy of the filterable-field list, and two of the four had diverged: the spell count was missing `nome`, and the NPC count listed **four** of the twelve fields the NPC fetch used.

Measured in the browser before the fix:

| URL                                       | Header said                    | Table rendered |
| ----------------------------------------- | ------------------------------ | -------------- |
| `/dashboard/admin/png?titolo=Arcivescovo` | 119 di 119 PNG trovati         | **0 rows**     |
| `/dashboard/admin/spells?nome=Dardo`      | 361 di 361 incantesimi trovati | **0 rows**     |

The rows were filtered, the count was not, and the pagination control offered thirteen pages of nothing. Not hypothetical, and not waiting on a future filter control — an edited URL was enough.

**Fixed by declaring the list once**, in `app/lib/config/queryFields.ts`, read by both functions. The alternative the item suggested — `prisma.$transaction([findMany, count])` — does not fit the architecture any more: TD-30 moved the rows behind a `<Suspense>` boundary so they stream, while the count is awaited in the page for the header and the pagination control. One shared declaration keeps both honest without giving that up.

`magicitems` keeps its narrower list (no `nome`, no `descrizione`). Its two functions already agreed with each other, so this preserves their behaviour rather than quietly widening it.

**Regression test** in `pagination.spec.ts`, written first and confirmed red — _expected 30, received 0_. After: `?nome=Dardo Incantato` reports **1 and renders 1**, which is the check that matters; two zeroes would also have "agreed".

The original description follows.

---

### TD-12 (original) 🟡 Pagination reads the table twice with divergent queries

`fetchFilteredX` and `getXCount` each build their own filter from the same search params. If one drifts from the other, the pagination control shows a page count that does not match the rows returned — a classic silent bug.

**Fix:** build the `where` clause once and pass it to both, or use a single `prisma.$transaction([findMany, count])`.

---

### TD-13 ✅ Opaque error handling — **DONE (2026-07-27, closed by TD-10)**

**Outcome:** `app/lib/errors/` holds a three-class hierarchy — `AppError` (abstract, carries its own `httpStatus`), `NotFoundError` (404) and `DatabaseError` (500, always constructed with the original error as `cause`). `toErrorResponse` maps a thrown error to a response, so the status lives with the error rather than being re-decided per handler.

**Two distinct bugs, both closed:**

1. **The cause was discarded.** Five `fetch*` functions did `console.error(error)` and then threw a fresh `Error("Failed to fetch …")`. With Postgres stopped, `/dashboard` said only _Failed to fetch card data._ — diagnosing it meant `docker ps`. They now throw `DatabaseError`, and `ECONNREFUSED` travels with the message. **Zero `console.error` remain in `app/lib/data/`.**
2. **A missing record was a 500.** The four `delete*ById` functions returned a bare `boolean`, so "no such row" and "the database is unreachable" were the same value and every handler answered 500 to both. They return `void` and throw now; a missing record is a 404.

**Tests (158, +17):** `errors.test.ts` covers the classes, including that `cause` survives and that subclasses report their own `name`; `errorPropagation.test.ts` covers the _call sites_, which is the regression that matters — nobody can quietly restore `console.error(error); throw new Error(…)` without a test going red. The endpoint suite gained 404 and 500 cases per domain, and `validation.spec.ts` now asserts 404 rather than merely "not 400".

**A small vindication while writing those tests:** the first run failed with `spells.count is not a function` — an incomplete Prisma mock of mine, reported precisely because `DatabaseError` had preserved the cause. Under the old code it would have read _Failed to fetch card data._

**Closed by TD-10, same day.** `DeleteButton`'s two `alert()` calls became `notifySuccess` / `notifyError` toasts when TD-10 landed, so the 404-vs-500 distinction this item wanted now actually reaches the user instead of stopping at the handler's return value. This entry stayed open in the register past that date — TD-10's own outcome note said as much at the time — nothing but the paperwork was missing.

**Verified 2026-07-30:** no `alert()` remains anywhere in `app/`, and `sendNotification` / `sendErrorNotification` no longer exist as functions — replaced by `app/lib/notifications/notify.ts` (client) and `logServerIssue.ts` (server).

The original description follows.

---

### TD-13 (original) 🟡 Opaque error handling

The prevailing pattern is:

```ts
} catch (error) {
  console.error("Database Error:", error);
  throw new Error("Failed to fetch spells.");
}
```

The original error is discarded, so the stack trace is lost. `deleteSpellById` returns a bare `boolean`, so "not found" and "database exploded" are indistinguishable — and the route handler maps both to HTTP 500, when "not found" should be 404. 34 `console.*` calls remain across the app.

**Fix:** a small typed error hierarchy (`NotFoundError`, `ValidationError`, `DatabaseError`), preserve `{ cause: error }`, map error types to correct HTTP status codes, and route user-facing messages through the notification system from TD-10.

**Confirmed in practice, 2026-07-22.** With Postgres stopped, `/dashboard` failed with nothing but `Error: Failed to fetch card data.` in a console otherwise full of React internals. The actual cause — a refused connection — went to `console.error` on the server and was discarded one line later:

```ts
} catch (error) {
  console.error("Database Error:", error);
  throw new Error("Failed to fetch card data."); // the cause dies here
}
```

A single `{ cause: error }` would have turned a manual `docker ps` hunt into reading the message. This is the strongest argument for the item and worth doing before the rest of Phase 2's polish. The proactive half — noticing the database is unreachable _before_ a page tries to render — is **TD-25**.

---

### TD-15 ✅ No accessibility pass — **DONE (2026-07-27)**

**Outcome:** `e2e/a11y.spec.ts` asserts **zero** axe violations across eleven pages — every list, every admin list, two forms and the dashboard — instead of the per-page allowlist TD-24 had to ship. Plus a keyboard test axe cannot express.

What the allowlist contained, and where each went:

| Violation                | Nodes        | Fix                                                                                                                                                                                                                                         |
| ------------------------ | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `color-contrast`         | 18–19        | White on `violet-500` measured **4.4:1** against the 4.5:1 that 14px text needs — it missed by a tenth, on every primary button in the app. White on `rose-500` measured 3.75:1. Both variants moved one step darker; violet-600 is ~5.9:1. |
| `link-name`              | 4–5 per page | The sidebar's icon-only "manage" links, and the pagination arrows. Both carry an `aria-label` now, and their icons are `aria-hidden`.                                                                                                       |
| `button-name`            | 3            | The icon-only sort controls in every table header. They name the column they order by.                                                                                                                                                      |
| `aria-toggle-field-name` | 0            | Already gone before this pass started — a stale entry, which is exactly the failure mode an allowlist has.                                                                                                                                  |

**Also fixed:** `app/ui/search.tsx` declared `<label htmlFor="search">` against an id no input carried, so the search field had no accessible name at all. That is why `filtering.spec.ts` had to reach it by placeholder; the workaround comment there is now obsolete but the selector still works.

**The focus ring, and a correction worth recording.** I first measured a focused button as `outline-style: none` and wrote that keyboard users had no indicator at all. That was wrong, and the method was the reason: **a programmatic `.focus()` does not match `:focus-visible`**, so the computed style reports `none` on a perfectly fine button. Tabbing there with a real keypress showed the browser's own `outline: auto 1px`. So this is not a fixed WCAG failure — it is a thin, browser-dependent default replaced with an explicit 2px ring at an offset, which reads on both the white sidebar and the dark content area. The test uses real `Tab` presses for the same reason.

**Not done:** `jsx-a11y` was already satisfied — it ships inside `eslint-config-next`, so TD-05 met that half on arrival. A screen-reader pass with an actual screen reader has not been attempted; axe covers the machine-checkable part only.

The original description follows.

---

### TD-15 (original) 🟡 No accessibility pass

Never audited. Likely issues given the component inventory: custom `Select` and `Modal` implementations (keyboard trap and ARIA correctness unverified), icon-only buttons in `MapControls` and `SortButton` (need accessible names), form inputs (label association unverified), and no visible focus-state audit.

**Fix:** add `eslint-plugin-jsx-a11y` (catches the static issues for free), add `@axe-core/playwright` assertions to the E2E suite, then do a manual keyboard-only pass over each list page and form. Accessibility is disproportionately noticed in portfolio review.

---

### TD-19 ✅ Mixed Italian/English identifiers — **DONE (2026-07-30)**

> **Correction (2026-07-30, docs audit).** The outcome below claims "every
> TypeScript/Prisma identifier is English". **It is not**, and the claim was never
> true as written: 16 Italian identifiers across 14 files and one directory
> survived this item, including two — `Circolo`→`Circle` and `Tarocco`→`TarotCard`
> — that the enum list further down explicitly names as renamed. Filed as
> **[[TD-33]]**. This entry is left as written, per the register's convention of
> keeping dated records intact; read it as "the metadata-layer rename is done",
> not as "no Italian identifier remains". The verification described below was
> real but scoped to what the compiler and the test suite could reach — which is
> exactly why it missed a set of identifiers that nothing type-checks against.

**Outcome:** every TypeScript/Prisma identifier is English. Postgres columns keep their Italian names via `@map` (per ADR-0005) — except the `png` table itself, which had no `@map` fallback available and so was actually renamed to `npc` (see below). No behaviour changed; `pnpm typecheck && pnpm lint && pnpm test && pnpm format:check` are green (173/173 unit tests), and the touched E2E specs (npc-crud, pagination, filtering, spells-crud, deities-list, validation, a11y — 48 tests) were re-run and pass.

**The database surprise this item's own sequencing note didn't anticipate.** Step 6 says "`png` → `npc` throughout, including the route segment and `PageType`" as if it were purely a TS-side rename like the others. Renaming the Prisma **model** `png` to `npc` renames the table too — `@map` only retargets a _field_, and there is no `@@map` equivalent left pointing at the old table name unless you add one deliberately. `prisma db push` reported it would drop the `png` table (119 rows) to recreate it as `npc`. Fixed with a hand-written migration, `ALTER TABLE "png" RENAME TO "npc"` — zero rows lost, verified by row count before and after — applied directly against the `db push`-managed development database and resolved via `prisma migrate resolve --applied`, the same pattern TD-11 established. Anyone repeating this move (a future model rename) should expect the same and budget for a real migration, not just `@map`.

**The `metaField` string literals were exactly the trap ADR-0005 predicted, and it caught two real misses.** `getQuery.ts` hardcodes the free-text-search and default-sort field as a literal (`whereClause.nome`, `orderBy.push({ nome: ... })`) — invisible to any enum-based search, and not covered by the "rename the enums" steps at all; found via the test suite going red, exactly the safety net the sequencing note was written to require. `NpcMetaField.alignmentDomain`'s value was first written as `"alignmentdomain"` (lowercase, matching the _old_ raw db column) instead of `"alignmentDomain"` (the new Prisma-facing field name) — caught by `pnpm typecheck`, not by inspection. Both are the "misses one string, doesn't fail to compile, silently stops filtering" failure this item's blocking note describes; the second one very nearly did exactly that.

**The reserved word.** `deities.classe` had no clean English single-word identifier once `class` was taken by the language — `class` is valid as a Prisma field name (property position) but not as a bare enum member. Resolved as `DeityMetaField.deityClass = "class"`: the member name is unambiguous TypeScript, its value is the exact Prisma field name `filterByMeta.ts` looks up at runtime.

**E2E specs needed the same fix as production code, for the same reason.** `pagination.spec.ts` had `?nome=Dardo` and `filtering.spec.ts` waited on `/livello=2/` — both are query-string literals `validateParams.ts` matches against `pageMetaFields` keys, so post-rename they would have matched nothing, silently returned the unfiltered set, and the test would have passed anyway (self-consistent count-vs-rows assertions don't care that the filter never actually applied). Not a hypothetical: caught by actually running the specs, not by reading them. This is the transitional-state warning in CLAUDE.md generalized to test code — a `.spec.ts` file is exactly as string-keyed as `getQuery.ts` is.

**What stayed Italian, deliberately:** game-data enum _values_ (`Subclass.BardoSapienza`, `Rarity.Comune`), campaign content, UI `label`/`placeholder` copy, and the `PNG` abbreviation in on-screen text (legitimate D&D-Italian shorthand for _Personaggio Non Giocante_ — not the collision with the image format the item's own description was worried about, which was a code-identifier problem, not a copy one). Nine other renamed enum files (`Rarita`→`Rarity`, `Allineamento`→`Alignment`, `DominioAllineamento`→`AlignmentDomain`, `Fazione`→`Faction`, `Circolo`→`Circle`, `SottoClasse`→`Subclass`, `ColoreMagia`→`MagicColor`, `Elemento`→`Element`, `Festivita`→`Holidays`, `GradoPatrono`→`DeityRank`, `NomePatrono`→`DeityName`, `TipoPatrono`→`DeityType`, `TitoloPatrono`→`DeityTitle`, `TipoTradizione`→`TraditionType`, `Tarocco`→`TarotCard`) kept their enum member names as the D&D terms where translating them would have produced worse identifiers than the Italian originals (`Subclass.WarlockFatato`, not `Subclass.FeyPatronWarlock`).

**Verified against the running app, not just the type checker.** All four domain admin lists, their sort/filter controls, and edit-form pre-population (including the `class` field) were exercised in a browser against the real 119-NPC / 361-spell / 62-item / 6-deity dev database — same counts before and after, no console errors, edit forms correctly pre-filled from existing records.

The original description follows.

---

### TD-19 (original) 🟠 Mixed Italian/English identifiers

**Where:** ~1,000 occurrences across 54 of 288 TypeScript files, plus `prisma/schema.prisma` and `app/seed/initial-data/`
**Decision:** [ADR-0005](./adr/0005-english-identifiers.md)
**Blocked by:** TD-03 (working test suite), TD-08 (typed metadata) — see _Sequencing_ below

The codebase mixes languages without a rule. Models are English (`spells`, `magicitems`, `deities`) except one Italian abbreviation (`png`); columns are Italian (`nome`, `descrizione`, `rarita`, `tempodilancio`); functions are English (`fetchFilteredSpells`); enums are Italian (`Allineamento`, `Fazione`, `Circolo`). The pattern is chronological, not semantic.

`png` is the worst offender: it collides with the image format, and the repo simultaneously contains a `/dashboard/png` route, a `.*\.png$` pattern in `proxy.ts`'s matcher, and real `.png` files in `public/`. No bug today — the regex requires a literal dot — but the ambiguity is standing.

**Target:** all identifiers English, all UI copy Italian, `png` → `npc`. Postgres columns keep their Italian names via Prisma `@map`, so there is no migration and no data risk.

**Sequencing — this is the important part.** The metadata layer is **string-keyed**: field names appear as literals (`metaField: "descrizione"`) and as dynamic index keys (`whereClause[item]`, `pageMetaFields[item].fieldType`). TypeScript cannot verify these. A rename that misses one string does not fail to compile — it produces a filter that silently stops filtering. Run this only after TD-03 gives you tests and TD-08 makes the metadata keys typed; at that point the refactor is largely compiler-verified.

**Fix**

1. Add `@map` to every Prisma field, renaming the TS-facing name only. Regenerate the client.
2. Rename data-layer functions and their arguments.
3. Rename enums, enum members, interfaces and types.
4. Rename metadata keys and the `metaField` string literals — the step tests must cover.
5. Rename `app/seed/initial-data/` in the same commit; it references field names directly.
6. `png` → `npc` throughout, including the route segment and `PageType`.
7. Where an Italian D&D term has no clean English equivalent (`circolo`, `grado patrono`), use the English concept as the identifier and keep the Italian term as the metadata `label`.

**Land it as one pure-rename commit** with no behaviour change, then add the SHA to `.git-blame-ignore-revs` so it does not dominate `git blame`.

**Done when:** no Italian identifier remains outside UI copy and `@map` arguments; `pnpm typecheck && pnpm test && pnpm test:e2e` all green.

---

### TD-20 ✅ TypeScript strictness stops at `strict` — **DONE (2026-07-31)**

**TD-20b outcome (2026-07-31).** `noUncheckedIndexedAccess` is now on. The "exclude the maps module via its own tsconfig" option this item left open turned out not to exist as stated: TypeScript compiler options apply per-Program, not per-directory — a file reachable by import (as every file in `app/modules/maps/` is, via `WorldMap.tsx`) is checked under the root program's options regardless of `exclude`. The only real mechanism for a different option set on a subtree is Project References (`composite: true`, declaration emission, separate `tsc --build` step), which was judged too large and too risky against `next typegen`'s pipeline for what this item needs. Went with the other documented option instead: a non-null assertion at each of the 20 sites, one line each, with a comment naming why the index is safe there (loop bound, prior length check, a fixed-length literal array, or a regex with a known capture-group count) — the same pattern this item's own `firstOptionValue.ts` helper already established for the identical problem. No behaviour change; nothing here was a guess, each assertion states the invariant that makes it true.

Six more errors than the 20 this item recorded showed up on enabling the flag — none in the maps module. `firstOptionValue.ts` itself needed one (its own doc comment already argued for exactly this fix but the assertion was never added), and TD-02b's test additions (`fetchFilteredSpells.test.ts`, `buildEntitySchema.test.ts`) had three untyped array-index reads each apparently safe by test construction. Fixed the same way. `pnpm typecheck && pnpm lint && pnpm test && pnpm format:check` all green (213/213 unit tests).

**`noUnusedLocals` stays rejected**, per the reasoning already recorded below — the 13 "unused" imports in `WorldMap.tsx` are deliberate unwired scaffolding, not dead code, and forcing their deletion would fight that practice rather than serve it. Nothing else in this item remains open.

The original TD-20b framing follows for context.

### TD-20 (original framing) ◑ TypeScript strictness stops at `strict` — **batch 1 partly done (2026-07-22)**

**Where:** `tsconfig.json`

**Enabled (TD-20a):** `target: ES2022`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `noImplicitOverride`, `noUnusedParameters`. `typecheck` stays green. Fixes were small: `_`-prefixed the required-but-unused `request` params in the four DELETE handlers and `prevState` in `authenticate`, two `override` keywords in `MapErrorBoundary`, three explicit returns in effects, and two dead destructured props (`buttonState`, `searchParams`) dropped from `BaseButton` / `ListPage` — both still declared in their interfaces and passed by callers, just no longer read.

**Batch two, part one — `exactOptionalPropertyTypes` enabled (2026-07-27).** 28 errors, every one the same shape: an optional property declared `x?: T` receiving `T | undefined`. Under this flag those differ — `?` means "absent or T", not "T or undefined" — which is the distinction it exists to draw. Each declaration was made to say what it accepts (`x?: T | undefined`) rather than anything being silenced. Two vendored shadcn components needed real fixes rather than widening (`sonner`'s theme cast is `NonNullable` now; `dropdown-menu` spreads `checked` conditionally instead of forwarding a destructured optional). No `@ts-expect-error` anywhere.

**Batch two, part two — `noUncheckedIndexedAccess` is NOT enabled, and this is the reason.** It reports 54 errors. All 34 outside `app/modules/maps/` are fixed, so the flag is one directory away; the remaining **20 are all in the vendored maps module**, and they are index reads in geometry code: `points[i]` in `useMeasurement`, bounds destructuring in `maps.ts`, regex capture groups in `coordinates.ts`, `selectedLayer` in the tile switcher.

They are worth fixing — a wrong index there produces `NaN` silently rather than throwing. But a `?? 0` in a distance calculation changes an answer instead of preventing a crash, and the E2E map coverage is mount, world-switch and context-menu; it does not exercise measurement at all. Rewriting twenty sites of vendored geometry that no test covers is how a refactor quietly changes what the map reports.

**Done when** either the maps module gains coverage for measurement and coordinates and then the twenty are fixed, or the module is excluded from the flag through its own tsconfig. Not "when someone adds twenty `?.`".

What the app-side work bought, even with the flag off: `availableMaps[selectedMap]` now falls back instead of assuming the index is valid, `fieldMeta[key]` is read once and guarded in four places, and `defaultValue: list[0].value` goes through `firstOptionValue`.

**A rejected approach, recorded so it is not retried.** The nineteen `defaultValue: list[0].value` declarations were first fixed by annotating every option list as a non-empty tuple. That silently _widened_ several of them — a numeric list declared `SelectOption` rather than `SelectOption<number>` turns `defaultValue` into `string | number` and breaks the `PageMeta` discriminated union TD-08 built. One helper with one documented assertion replaced nineteen annotations.

**Split out on purpose — measured, not as the doc assumed:**

- **`noUnusedLocals` (41 errors) — likely rejected for this repo, not just split.** Some are genuine dead imports, but **13 are in `app/ui/geography/WorldMap.tsx`**, and the DM has confirmed those are _unwired scaffolding, not dead code_: the maps module (`app/modules/maps/`) is a vendored library and `WorldMap` is a thin MVP that will wire more of it up over time. `noUnusedLocals` would force deleting exactly that optionality. So this flag conflicts with a deliberate practice here (keep unused-but-intended imports/handlers) and should probably **not** be enabled — or only with those files excluded. Decide with the DM before touching it; do not delete the scaffolding to satisfy the flag.
- **`verbatimModuleSyntax` — 211 errors, not "low, mechanical" as the row below claims.** Auto-fixable but a 211-line diff across the repo; it deserves its own reviewable commit.

One dead prop remains (`ListPage.searchParams`): declared in its interface, never read. Clean it with the `noUnusedLocals` pass. (`BaseButton.buttonState` was the other one — it is no longer dead: the planned loading/active/disabled/default feature was implemented 2026-07-25, so the prop is now read and drives the rendered button. Its ad-hoc predecessors — `SelectButtonery`'s hand-rolled `bg-violet-700` active styling and `PageForm`'s manual save spinner — were folded into it.)

**Follow-up left by that change:** `app/ui/components/Spinner.tsx` (the full-page framer-motion loader) is now unreferenced — `PageForm` was its only caller, and the loading state uses a small inline `animate-spin` SVG instead, which suits a 40px button far better than a `min-h-100` page loader did. Per the _unused is not dead_ rule, it was left in place: it reads as an intended full-page loader (e.g. for a future `loading.tsx`), not a tutorial leftover. Wire it into a real page loader or retire it deliberately — do not delete it in a drive-by cleanup.

**No longer blocked.** TD-08 is done: the `any` count is zero and `no-explicit-any` is an error, so the next tier of strict flags can be attempted whenever someone picks this up.

`strict: true` **is already enabled**, and since TD-04 it does real work — `pnpm typecheck` is a genuine gate now, not decoration. What still blunts it are the `any` escape hatches: **28 across 17 files** by the linter's count (the original audit's "16 across 6" undercounted — it only looked at the metadata/query core and missed the per-domain fetch/count functions). TD-08 removes them.

Once TD-08 lands, the next tier of flags becomes worth enabling. None of these are on today:

| Flag                                    | What it catches                                                                                                                  | Expected cost                                                                                                                                                                           |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `noUncheckedIndexedAccess`              | `arr[i]` and `record[key]` typed as `T` when they may be `undefined`                                                             | **High.** The metadata layer is full of dynamic lookups (`pageMetaFields[item]`) — this is exactly where the bugs are, and exactly why it will be noisy. Enable last, expect real work. |
| `noUnusedLocals` / `noUnusedParameters` | Dead variables — would have caught the unused `isOnDashboard` / `isApiRoute` in `auth.config.ts` and the `SpellMetaField;` no-op | Low. Mostly deletions.                                                                                                                                                                  |
| `noImplicitReturns`                     | Functions returning `undefined` on some paths                                                                                    | Low.                                                                                                                                                                                    |
| `noFallthroughCasesInSwitch`            | Missing `break`                                                                                                                  | Low.                                                                                                                                                                                    |
| `noImplicitOverride`                    | Accidental method shadowing                                                                                                      | Low; few classes here.                                                                                                                                                                  |
| `exactOptionalPropertyTypes`            | `{ x?: string }` accepting an explicit `undefined`                                                                               | Medium. Relevant to `PageMeta`'s optional fields.                                                                                                                                       |
| `verbatimModuleSyntax`                  | Type-only imports not marked `import type` — would have caught the `auth.config.ts` import bug                                   | Low, mechanical.                                                                                                                                                                        |

Also: **`target` is `ES2017`**, which is dated for a Next 16 app and forces needless downlevelling of async/await and object spread. `ES2022` is the sensible floor.

**Fix:** enable in two batches, one commit each, so failures are attributable. Batch one is the cheap flags (`noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `noImplicitOverride`, `verbatimModuleSyntax`) plus the `target` bump. Batch two is `exactOptionalPropertyTypes` then `noUncheckedIndexedAccess`, each on its own.

Do **not** enable everything at once and then fix 200 errors in a single commit — the diff becomes unreviewable and genuine bugs hide among the noise.

**Done when:** each flag is on and `pnpm typecheck` is green, or the flag is explicitly recorded here as rejected with a reason.

---

### TD-21 ✅ UI strings are hardcoded; the app must ship in Italian and English

**Where:** `app/ui/**`, `app/dashboard/**`, `app/lib/config/**` (the `label` / `placeholder` fields and every options array)
**Decision:** [ADR-0006](./adr/0006-bilingual-ui.md)
**Blocked by:** nothing — TD-08 and TD-19 are both done

> **The "do them together" plan is void (noted 2026-07-30).** This item used to
> read _"Do together with: TD-19 (same 54 files)"_, and ROADMAP.md still framed
> the two as deliberately adjacent to halve the cost of opening those files once.
> **TD-19 shipped alone on 2026-07-30**, so that saving is already spent: this
> item now pays the full cost of reopening the domain files by itself. Nothing
> blocks it, and the sequencing argument for pairing them no longer applies —
> do not go looking for a way to combine them.
>
> One consolation: TD-19 renamed the field identifiers first, so the string
> extraction below happens against English keys (`labelKey: "spells.level.label"`,
> not `"spells.livello.label"`), which is the better order of the two.

Italian copy is written inline in components and in the metadata `label` and `placeholder` fields. The product ships bilingual (it + en), so this is a feature, not groundwork.

**Scope — the boundary is the important part.** Three categories of text, only two of which get translated:

| Category              | Example                                   | Translated?         |
| --------------------- | ----------------------------------------- | ------------------- |
| UI chrome             | "Salva", "Nessun risultato"               | ✅ catalogue        |
| SRD domain labels     | `rarita: "Raro"`, `circolo: "Evocazione"` | ✅ catalogue        |
| Campaign content (DB) | Spell descriptions, NPC biographies       | ❌ stays as written |

Campaign content is user data, not copy. Making it bilingual would mean translation columns and dual inputs on every form — rejected in ADR-0006 on data-entry cost. No schema change is implied by this item.

The SRD label set is roughly 150 terms (rarities, alignments, schools, casting times, patron ranks) with canonical translations in the official rulebooks. It is the half that decides whether the app _feels_ bilingual: an English UI with a dropdown still reading _Caotico Neutrale_ has not achieved anything.

**Why it is blocked by TD-08.** `label: "Livello"` becomes `labelKey: "spells.level.label"`, which changes `PageMeta`'s shape and touches every consumer that reads `label` — forms, list headers, filters, `getDataLabel`. Doing this while `PageMeta` is still loosely typed means no compiler help across ~45 field declarations.

**Why it goes with TD-19.** That rename already opens all 54 domain files. Extracting strings in the same pass costs a fraction of a separate one.

**Fix**

1. Install `next-intl`; configure `localePrefix: "as-needed"` (Italian unprefixed, English under `/en`).
2. Create `messages/it.json` and `messages/en.json`.
3. Convert `PageMeta.label` / `placeholder` to message keys; update every consumer.
4. Convert the options arrays in `app/lib/config/**` to key-based labels; update `getDataLabel`.
5. Extract inline component copy, file by file, as TD-19 touches each one.
6. Translate: SRD terms from the official rulebooks (do not invent translations for game terms), UI chrome freely.
7. Add a locale switcher and persist the choice via cookie.
8. CI check that both catalogues have identical key sets.

**Done when:** no user-facing string literal remains in a component or config file; both catalogues are complete with matching keys; `/en/dashboard/spells` renders fully in English including every dropdown.

**Progress (2026-07-30) — step 1 done, uncommitted on `td-33-italian-identifiers`, not yet its own branch.**
Steps 3–8 not started. What's in the working tree:

- `next-intl` installed; `i18n/routing.ts` (`localePrefix: "as-needed"`, `it`/`en`), `i18n/navigation.ts`, `i18n/request.ts`.
- Routes moved: `app/dashboard`, `app/login`, `app/page.tsx` → `app/[locale]/`. Root `app/layout.tsx` deleted; `app/[locale]/layout.tsx` now holds `<html>`/`<body>` plus `NextIntlClientProvider` and `generateStaticParams`.
- `proxy.ts` rewritten to compose next-intl's middleware with the TD-01 auth gate. **Do not simplify this back to `NextAuth(authConfig).auth((req) => intlMiddleware(req))`** — two real bugs were found and fixed there:
  - Passing a callback into `auth()` makes NextAuth **skip its own redirect-to-login branch entirely** (confirmed by reading `next-auth/lib/index.js`: the `authorized`/redirect branch is only reached when `auth()` is called with no wrapped handler). That composition silently disabled TD-01's gate — caught by `e2e/auth.spec.ts`'s "unauthenticated visit redirects to login" test going green→red.
  - NextAuth's internal signIn-page check is a literal `pathname !== authConfig.pages.signIn` (`"/login"`, unprefixed) — it never matches a locale-prefixed path like `/en/login`, which loops the auth redirect against next-intl's own locale redirect forever for any non-Italian `Accept-Language`. Fixed by replicating the gate manually in `proxy.ts` with `getToken` (session read, no redirect side effect) and a locale-stripping compare instead of relying on NextAuth's built-in redirect.
  - Verify any future change to `proxy.ts` against `pnpm test:e2e e2e/auth.spec.ts --project=unauthenticated` (all 4 cases) — that spec is what caught both bugs.
- `admin/*/new/page.tsx`'s `redirect()` calls and the root `page.tsx` switched from `next/navigation` to `i18n/navigation.ts`'s locale-aware equivalents.
- `messages/it.json` / `messages/en.json` created empty (`{}`) — no keys yet.
- Verified: `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test` (173/173), `pnpm test:e2e e2e/auth.spec.ts --project=unauthenticated` (4/4), `pnpm test:e2e e2e/filtering.spec.ts --project=chromium` (4/4, exercises the authenticated flow through the restructured routes).

**Where step 3 stalls, and why it wasn't started.** `PageMeta.label`/`.placeholder` and `SelectOption.label` are structurally-typed and used by every domain config file — renaming them to `labelKey`/`placeholderKey` is not containable to spells-as-a-template the way step 5's file-by-file extraction is. TypeScript forces the rename across all ~19 config files (4 `*Meta.ts` + ~15 options arrays) in the same pass, even though only one domain would get real translation keys wired up immediately. That's a mechanical, low-judgment rename once the shape is decided — a good candidate to run on a cheaper model, one domain at a time, verifying `pnpm typecheck` after each.

**The design call this step needed is now made: [ADR-0007](./adr/0007-message-key-resolution-boundary.md).** Read it before touching any file — it changes the shape of the work described above.

> **Correction (2026-07-30).** An earlier version of this note recommended "a small resolver component" returning `ReactNode` from `getDatum`. **That approach is wrong and is rejected in ADR-0007.** It fails on three counts, all visible in the existing consumers: `sortSelectOptions` sorts by label text _before_ render so a key cannot be ordered; `placeholder` and `<option>` text are string attributes a `ReactNode` cannot fill; and Server Components would each need a client boundary. The note is corrected rather than deleted because the idea looks reasonable until you check what the consumers do with the value.

ADR-0007's shape, in brief: split `SelectOption` (authored, `labelKey`) from `ResolvedOption` (render-ready, `label`), bridged by one pure `resolveOptions(options, t)` that works under both `useTranslations` and `getTranslations`. `sortSelectOptions`/`getDataLabel` keep their logic but accept only `ResolvedOption[]`, so a missed resolution is a type error. `getDataLabel`'s string-keyed `customLabel?: string` becomes a typed `useShort?: boolean` — that parameter is a live instance of the string-keyed hazard `CLAUDE.md` warns about, and the rename silently breaks it.

**Measured before deciding (2026-07-30):** 39 `getDatum` declarations, of which **22 are `(datum) => getDataLabel(sameOptions, datum)`** restating what the field's own `options` already says — ADR-0007 deletes those rather than threading a translator into them. 7 sites read `SelectOption.label`; 4 read `PageMeta.label`.

**The content question is settled (2026-07-30): `tarotCards`, `factions` and `locationList` ARE translated**, like every other option list — their names are descriptive, not invented proper nouns, so they are not a category-3 exception under ADR-0006. There is no second shape and no untranslated list. `celestialBodies` was not covered by that decision; confirm it the same way when extraction reaches it. Do not reopen this as "should the DM's world be translated" — campaign content in Postgres is untouched and stays untouched; only the _config_ lists were ever in question.

**Suggested execution order** — mechanical now that ADR-0007 is accepted, so a cheaper model suits it (Haiku 4.5, low/medium effort), verifying `pnpm typecheck` after each step:

1. `SelectOption` → `labelKey`/`shortLabelKey`; add `ResolvedOption`; add `resolveOptions`.
2. `sortSelectOptions` + `getDataLabel` to `ResolvedOption[]`; `customLabel` → `useShort`.
3. The 7 `SelectOption.label` consumers, then the 4 `PageMeta.label` ones.
4. Config files **one domain at a time, spells first as the template** — each domain means: keys into the config file, and the matching entries into _both_ `messages/it.json` and `messages/en.json` in the same commit. Never leave a key without both catalogue entries. SRD terms take their published translations; do not invent English for a game term.
5. Delete the 22 redundant `getDatum` closures (separate commit — it is a behaviour-preserving deletion and must be reviewable on its own).

Steps 6–8 of the original fix list above (inline component copy, the locale switcher, the CI key-set check) come after all of this and are untouched by ADR-0007.

**Progress (2026-07-30) — steps 1–3 done, step 4 done for spells (the template domain), on branch `td-21-message-key-resolution`.**

- **Step 1.** `SelectOption` (`app/lib/definitions/types/SelectOption.ts`) now has `labelKey`/`shortLabelKey`; `ResolvedOption` (`label`/`shortLabel`) and `resolveOptions(options, t)` added alongside it.
- **Step 2.** `sortSelectOptions` and `getDataLabel` accept `ResolvedOption[]`; `getDataLabel`'s `customLabel?: string` is now `useShort?: boolean`. **One case the ADR didn't cover surfaced here:** `deityMeta.ts`'s `color` field used the same string-keyed parameter to pull a CSS class (`colorClass`) rather than a label — not a translation concern at all. Split into a dedicated `getOptionColorClass(options, value)` (`app/lib/utils/data/getOptionColorClass.ts`), called directly from `DeityCard.tsx` instead of through `getDatum`.
- **Step 3.** The 7 `SelectOption.label` consumers (`Select/index.tsx`, `SelectButtonery.tsx`, `SortableHeader.tsx`, `FormField.ts`) now resolve via `resolveOptions(options, t)` with `useTranslations` (client components). **`PageMeta.label` itself was left untouched** — ADR-0007 only decides the `SelectOption`/`ResolvedOption` split, not field-label keying, and the 4 sites reading `PageMeta.label` (`EntityList.tsx` ×2, `FormErrorSummary.tsx`, `InputComponent.tsx`) weren't broken by the option-type change, so there was nothing there to migrate under this ADR.
- **Step 4 (spells only).** All six spells option lists (`levels`, `subclasses`, `classes`, `tempiDiLancio`, `gittate`, `durate`, `tiriSalvezza`) converted to `labelKey`; `messages/it.json` and `messages/en.json` both carry the full `spells.*` key set (levels, classes, subclasses, casting times, ranges, durations, saving throws). SRD terms (classes, Wizard schools, Cleric domains, Druid circles, Warlock patrons) got their official English names; the setting's own homebrew subclass flavor (`Cavaliere Nero` → "Black Knight", the elemental Sorcerer reskins) got literal descriptive translations, same treatment as `tarotCards`/`factions`.
- **Step 5 done for spells, ahead of schedule** (the user chose to do steps 4+5 together per domain rather than as one pass at the end across all domains — the redundant `getDatum` closures would not otherwise have compiled once their options lost `.label`). `PageMeta.getDatum` is now **optional**: an option-backed field displays through its `options`, not through a hand-written lookup closure. New `resolveFieldValue(meta, value, t, useShort?)` (`app/lib/utils/data/resolveFieldValue.ts`) is the one place that decides "resolve via options" vs. "call `getDatum`" — `renderFieldValue.ts` (used by `EntityList.tsx`, every domain's admin list) and `SpellCard.tsx` both call it now instead of indexing `getDatum` directly. Deleted the 5 redundant spells closures (`level`, `circle`, `classes`, `castingTime`, `range`, `duration`, `savingThrow` — 7, not 5); kept `components`, `ritual`, `concentration`, `upcast` (genuine formatters).
- **A second, unrelated hazard found and fixed while touching `subclasses.ts`:** its module-level sort ordered by `label` text — resolved too late to know at that point, exactly ADR-0007's constraint #1 ("sorting happens before render"). Changed the fallback comparator from `label.localeCompare` to `value` order (the enum happens to already group entries by class); documented in the file. This changes the raw declaration order `SelectButtonery` renders in when it doesn't go through `sortSelectOptions` — worth knowing if a filter button row's order looks different from before.
- **A Server/Client Component trap hit and fixed:** `SpellCard.tsx` has no `"use client"` of its own but is pulled into the client bundle transitively (`SpellLibrary.tsx` is `"use client"`) — `await getTranslations()` (server-only) threw at runtime despite compiling cleanly. Fixed by switching to `useTranslations()` (sync, client) and dropping `async` from the component. **Watch for this same trap in the other three domains' Card components** — check whether each is actually reached from a `"use client"` ancestor before choosing `getTranslations` vs. `useTranslations`.
- **Verified in the browser**, both locales: `/dashboard/spells` (Italian, default) renders "Bardo, Chierico, Druido..." class filters, "Trucchetto, 1° Livello..." level filters, and an expanded card shows "1 Azione Standard" / "9 Metri" / "8 Ore" / translated subclass names. `/en/dashboard/spells` renders "Bard, Cleric..." / "Cantrip, Level 1..." and the same card in English ("1 Action" / "9 Meters" / "8 hours" / "Paladin - Black Knight, ..."). `pnpm typecheck` / `pnpm lint` / `pnpm format:check` / `pnpm test` (173/173) all pass — the only residual `typecheck` errors are the three domains below, expected.
- **Deity done (2026-07-30).** Same recipe, same session. `magicColors`, `tarotCards`, `deityTypes`, `deityLevels`, `energyElements`, `traditionTypes` (all in `app/lib/config/deity/`) converted to `labelKey`; `celestialBodies` and `celestialPlanes` (`app/lib/config/geography/`) converted too, ahead of the geography domain itself — `deityMeta.ts`'s `celestialBody` and `residence` fields pull them in directly, so deity's compile depended on it. `messages/it.json`/`en.json` gained `deities.*` (colors, types, ranks, elements, traditions, tarotCards) and `geography.*` (celestialBodies, planes). All 8 redundant `getDatum` closures deleted from `deitiesMeta`; `DeityCard.tsx` calls `resolveFieldValue` for each, same Server/Client trap as spells (`DeityLibrary.tsx` is `"use client"`, so `useTranslations` not `getTranslations`).
  - **A live runtime crash found in the browser, not by the type checker.** `DeityLibrary.tsx`'s `SelectButtonery` filters on `alignment`/`alignmentDomain` — shared fields declared in `npcMeta.ts`, not deity's own. `SelectButtonery` now calls `resolveOptions` unconditionally, and `pageMetaFields: Record<string, PageMeta>`'s type annotation is a widening cast that doesn't verify the underlying values — so TypeScript stayed green while every deity page threw `MISSING_MESSAGE: Cannot read properties of undefined (reading 'split')` at runtime, because `alignments.ts`/`alignmentDomains.ts` still had `.label`, not `.labelKey`. This is exactly the "compiler won't catch what you miss" hazard `CLAUDE.md` warns about, now demonstrated at the `Record<string, PageMeta>` boundary rather than the `metaField` string-keying it originally named. **Fixed by migrating `alignments.ts` and `alignmentDomains.ts` too** (`npc.alignments.*`, `npc.alignmentDomains.*` in both catalogues) — two files pulled out of the untouched `npc` domain because a field a migrated domain's UI depends on. `npcMeta.ts`'s `location` and `faction` fields are untouched and still work today only because `DeityCard.tsx` never migrated their call sites off `.getDatum?.()` — **when npc is migrated, re-check every other domain's Card/Library for the same kind of cross-domain field reuse** before assuming a domain's migration is self-contained.
  - **Console errors from a stale browser tab looked like a real regression twice** during verification (`SpellCard` in the previous session, `DeityCard.alignments` in this one) — after a fix actually landed, `read_console_messages` kept replaying old entries from the same tab across `navigate` and even `window.location.reload()`. Confirmed by opening a **fresh tab**: zero errors, correct content both times. Trust a fresh tab over a reused one when a "still broken after the fix" console error doesn't match what the page renders.
  - **Verified in the browser**, both locales, including the filters actually filtering (not just displaying): `/dashboard/deities` renders "Legge/Neutralità/Caos" and "Bene/Neutrale/Male" filter rows, card borders keep their `getOptionColorClass` colors, and an expanded card shows "Paradiso (Sole), Cieli" / "Acquario" / "Il Matto" / "Acqua (Arcana)". `/en/dashboard/deities` renders "Law/Neutrality/Chaos", "Good/Neutral/Evil" (clicking "Evil" correctly filters to 2 of 6), and card text like "Shadow Demon Archon, Law/ Good (Bard - College of Valor)". Deity names/titles (`Elune`, `il Provatore`, …) stay Italian — campaign content, untouched by design.
- **Npc done (2026-07-30).** Same recipe, same session, immediately after deity. `alignments.ts`/`alignmentDomains.ts` were already migrated while unblocking deity (see above); this pass did the rest: `locationList.ts` (`app/lib/config/geography/`, pulled in by npc's `location` field — same cross-domain situation as `celestialBodies`/`celestialPlanes` for deity) and `factions.ts`. `FactionItem` interface's `label: string` became `labelKey: string`. `npcMeta.ts`'s `location`/`faction` closures deleted (the unused `getDataLabel` import went with them). `NpcCard.tsx` switched its one option-backed display (`location`) to `resolveFieldValue` — `personality`/`appearance`/`title`/`position`/`name` stay on `.getDatum(...)` unchanged, they're plain string fields with no options, never in scope. `messages/it.json`/`en.json` gained `npc.locations.*` and `npc.factions.*` — genuine translation work, not just SRD lookup: the setting's own place and faction names (`"Congrega delle Megere"` → `"Coven of the Hags"`, `"Regno di Kang"` → `"Kingdom of Kang"`), per ADR-0007's explicit decision that `locationList`/`factions` get real English renderings same as `tarotCards`. True invented proper nouns (`Norgam`, `Butwhag`, `Ankheet`, `Valleferro`, `Skreebars`, `Miravia`, `Barak Thor`, `Annunaki`, `Quel'Thalas`) stay as-is in both catalogues — that's the ADR-0006 category-3 line, still real, just narrower than a whole list.
  - **Confirmed the cross-domain-reuse hazard immediately.** `DeityCard.tsx`'s `residenza` line also reads npc's `location` field (`DeityMetaField.location` shares the same underlying `NpcMetaField.location` meta) — migrating `locationList` turned its `.getDatum?.()` call into a second compile error next to the one `npcMeta.ts` itself produced, caught by `pnpm typecheck` before the browser ever ran. Fixed in the same pass. This is the second time in two domains a field reuse only showed up as a type error mid-migration rather than being visible from reading the domain's own meta file — treat it as the default expectation now, not a surprise, for every remaining domain.
  - **Verified in the browser, fresh tab, zero console errors both times:** `/dashboard/npc` (auto-redirected to `/en/...` by the browser's `Accept-Language`) renders all 33 location filter buttons translated ("Paradise (Sun)", "Coven of the Hags", "Isle of Captain Cork", …) and filtering by one narrows the count correctly (0 of 119, then 4 of 119 for "Isle of Captain Cork"). Re-checked `/dashboard/deities` afterward to confirm the `location` fix didn't regress it — same zero-error, correct-filter-count result. Did not get a screenshot of `NpcCard`'s expanded `location` line specifically (headlessui `Disclosure` didn't register clicks reliably through the automation tooling this session — a tooling flakiness, not a code signal), but it runs the identical `resolveFieldValue` call already proven correct on the filter row and on `DeityCard`'s own `location` line.
- **Magicitem done (2026-07-30) — step 4 is now complete, all five domains migrated.** Smallest domain, no cross-domain surprise this time: `rarity.ts` and `item-types.ts` (both `app/lib/config/magicitem/`, wholly owned by magicitem) converted to `labelKey`; both are D&D 5e SRD terms (rarity tiers, magic item categories) with official published translations, not homebrew content. `magicItemMeta.ts`'s two redundant `getDatum` closures (`rarity`, `type`) deleted. `MagicItemCard.tsx` switched both to `resolveFieldValue` (`MagicItemLibrary.tsx` is `"use client"`, `useTranslations` again). `attuned`'s boolean `getDatum` ("Sì"/"No") and the hardcoded "Richiede sintonia" string are untouched — plain UI copy, step 6's scope, not step 4's.
  - **`pnpm typecheck` was not clean after the config-file changes alone.** `InputComponent.tsx`'s `resolveOptions(declaredOptions, t)` call failed to infer a single `TValue` for `declaredOptions`'s type — the union of every domain's `.options` array now mixes number-valued lists (rarity, deity fields, …) with string-valued ones (`TempoDiLancio` in spells), and `resolveOptions<TValue extends string | number>` can't unify a mixed union against one type parameter. Not a magicitem-specific bug — it was latent since spells' string-valued options first joined the union, and simply hadn't been exercised by `pnpm typecheck` until the union grew enough branches. **Fixed with one explicit type argument**, `resolveOptions<string | number>(declaredOptions, t)` — `FormField.options` only ever wants the default `ResolvedOption<string | number>[]` anyway, so the narrower per-field inference `resolveOptions` normally provides was never needed at this specific call site.
  - **Verified in the browser, fresh tab, zero console errors, both locales:** `/dashboard/magicitems` in English (auto-redirected by `Accept-Language`) shows all 7 rarity filters and 9 type filters translated ("Common"/"Uncommon"/…, "Ring"/"Weapon"/…) with each of the 62 items' type+rarity pair resolved correctly; `/it/dashboard/magicitems` (explicit prefix, since the auto-redirect won't offer Italian to an English-preferring browser) shows the same in Italian ("Comune"/"Raro"/…, "Anello"/"Arma"/…). Item names (`Anello del Calore`, …) and "Richiede sintonia" stay Italian in both — correct, campaign content and un-migrated UI copy respectively.
  - **`pnpm typecheck` / `lint` / `format:check` / `test` (173/173) all clean with zero errors across the whole repo** — this is the first point since TD-21 started where that's true. Steps 1–4 of the suggested execution order are done. **Step 5 (delete the 22 originally-identified redundant `getDatum` closures) turned out not to need a separate pass**: each domain's migration deleted its own closures as it went (color, deityType, deityRank, tarotCard, celestialBody, element, deityClass, tradition, residence for deity; alignment, alignmentDomain, location, faction for npc; rarity, type for magicitem — 15 in total, plus the spells-domain ones from the session before this). Grep `getDatum: (datum: number) => getDataLabel(` across `app/lib/config/**` before assuming any remain.
  - **Not done, deliberately out of scope for step 4:** steps 6–8 of TD-21's original fix list — inline component copy still has hardcoded Italian strings (`"Richiede sintonia"`, `"Residenza"`, `"Astro associato"`, and others across the Card components touched this session), no locale switcher exists yet, and there is no CI check that `it.json`/`en.json` have matching key sets. All three are real remaining work, not part of the message-key resolution boundary ADR-0007 exists to close.
- **Step 5 done (2026-07-31) — no hardcoded UI string literal remains in `app/ui/**` or `app/[locale]/dashboard/**`.** Four commits, same session: a `common.*` namespace for shared chrome (nav, sidebar, login form + its two server-action error strings, search label, spinner, 404 page, dashboard overview, entity list table headers, form buttons, filter buttons, sort aria-label, select placeholder, brand name — 21 files); then spells, then deities+npc+magicitems together, then geography — each domain's page title/search placeholder/item name/new-item button (public `ListPage` and the admin list, previously two separately hardcoded copies of the same strings each) plus that domain's leftover `ItemMeta`/toast strings.
  - **Two more copy-paste bugs found and fixed while extracting, same shape as the `celestialBodies`/`location` cross-domain misses in step 4:** `npc/page.tsx` and `deities/page.tsx` both had `metadata.title` left over from `magicitems/page.tsx` ("Oggetti magici"); `npc/page.tsx`'s public search placeholder read "Cerca oggetto magici..." instead of its own. Both are the predictable result of four page files built by copying one and editing in place — worth a search for the same pattern if a fifth domain is ever added this way.
  - **All eight domain `page.tsx` files (public + admin, all four domains) switched from a static `export const metadata` to `generateMetadata()`.** The static export was never locale-aware even before TD-21 — the browser tab title was hardcoded Italian regardless of `/en/...`. This was a pre-existing gap step 5 happened to close in passing, not a step-5 requirement itself.
  - **Added a `next-intl` mock to `vitest.setup.ts`** (`useTranslations: () => (key) => key`): `Select`'s existing unit test rendered the component outside `NextIntlClientProvider`, the first component test to hit a component using `useTranslations` directly — no Card component had its own unit test, so this hazard hadn't surfaced in steps 1–4.
  - **Found, not fixed:** visiting an unmatched route under `/dashboard/*` (e.g. `/it/dashboard/nonexistent-xyz`) serves Next's default 404 page instead of `app/[locale]/dashboard/not-found.tsx`, authenticated or not. Confirmed unrelated to this session's change (which only converted that file to an async Server Component) — no existing test (unit or e2e) exercises this page's actual rendering, only `e2e/validation.spec.ts`'s API-level 404 status check. Flagged as a separate task, not investigated further here.
  - **A real gap in step 5's own verification, found and closed in the same session:** six files carried a `COPY` object per CLAUDE.md's single-object convention but were never actually wired to `next-intl` — grouped, not translated. The initial scoping pass read "has a `COPY` object" as "already migrated," which was wrong; found while wiring the step-6 locale switcher against `SpellForm`, then checked for the same pattern across the other three domain forms, `DeleteButton`, `FormErrorSummary`, and the dashboard `error.tsx` boundary. All six fixed the same way as the rest of step 5 (new keys under `<domain>.form.*` and `common.*`); `DeleteButton` also had three strings that were never even in its `COPY` object (an English-hardcoded "Delete" label and the confirm dialog's title/body). **If auditing a similar codebase convention again, grep for `useTranslations`/`getTranslations` alongside `const COPY`, not just the object's existence.**
- **Step 6 done (2026-07-31) — locale switcher added.** `LocaleSwitcher` (`app/ui/dashboard/LocaleSwitcher.tsx`), a `<select>` in `SideNav` built on next-intl's typed navigation (`i18n/navigation.ts`), so switching locale preserves the current path and query string (list filters, page number) rather than dropping back to the dashboard root. Persistence is next-intl's own `NEXT_LOCALE` cookie, already set by `createMiddleware(routing)` in `proxy.ts` on any locale-prefixed request — no new cookie logic needed.
  - **A namespace mistake caught by a `MISSING_MESSAGE` console error, not by `pnpm typecheck`:** `pagination.tsx`'s translations were declared under `common.list.pagination`, but the JSON has `pagination` as a sibling of `list` under `common`, not nested inside it. `next-intl` namespace strings are plain strings to the type checker — a typo there is invisible until runtime, exactly the "compiler won't catch what you miss" hazard `CLAUDE.md` names for the metadata layer, now demonstrated at the translation-namespace boundary too.
- **Step 7 done (2026-07-31) — CI check landed as a unit test, not a workflow step.** `messages/messages.test.ts` flattens both catalogues to dotted key paths and asserts the sets are equal; it rides the existing `test` CI job (`pnpm test` / `pnpm test:coverage`) rather than needing a new one. Verified it actually catches drift before committing: deleted one key from `en.json` locally, watched the assertion name the missing key, reverted.
- **Step 3 done (2026-07-31) — `PageMeta.label`/`.placeholder` migrated, the last item in TD-21's original fix list.** `PageMetaBase.label`/`.placeholder` renamed to `labelKey`/`placeholderKey`, mirroring `SelectOption` → `labelKey` from ADR-0007. Only three consumers ever read them directly — `InputComponent.tsx` (form field label + placeholder) and `FormErrorSummary.tsx` (validation-error field name) — all three already had a `t` in scope from earlier TD-21 commits. Migrated all ~45 field declarations: the three shared across every domain (`name`/`id`/`description` in `pageMetaFields.ts`) plus each domain's own (`<domain>.fields.<field>.{label,placeholder}`). `placeholderKey` is only declared where `InputComponent` actually reads it (`Text`/`Textarea` fields) — the property was already dead on `Select`-typed fields, so it's dropped rather than migrated.
  - **A real bug found and fixed while migrating, not just extracted:** 9 of `deityMeta.ts`'s 12 fields had `label` (and `placeholder`) set to the raw camelCase field name — `"titoloPatrono"`, `"astri"`, `"classe"` — not real copy. Every deity form field showed its own internal identifier as a label. Given proper labels in both languages, cross-checked against `DeityCard.tsx`'s equivalent labels (migrated in an earlier TD-21 commit) so the same field reads the same way in both places.
  - **Verified in the browser, both locales, all four domains' create forms:** field labels and placeholders render correctly; deity's fields no longer show their own camelCase names.
  - **Two more hardcoded-string surfaces surfaced while migrating step 3, both fixed in a follow-up commit the same session:**
    - `app/lib/config/listConfig.ts` — a **separate** set of hardcoded Italian strings (`ListColumn.label` for table headers, `emptyMessage`, `editModalTitle`), never sourced from `PageMeta.label`. `ListColumn.label` → `labelKey`, mostly reusing the same key as the field's own `PageMeta.labelKey` (a column header and a form label are normally the same word); the one genuine divergence (magic items' "Sintonia" column vs. "Richiede sintonia" form label) got its own `magicItems.fields.attuned.shortLabel`. `emptyMessage`/`editModalTitle` → `emptyMessageKey`/`editModalTitleKey`; `editModalTitleKey` reuses each domain's existing `<domain>.form.editTitle` rather than duplicating it, since the two were always the same string.
    - Three `getDatum` closures rendered a hardcoded string depending on a boolean value: `spells.ritual` → `"Rituale"`/`""`, `spells.concentration` → `"Sì"`/`"No"`, `magicitem.attuned` → `"Sì"`/`"No"`. `resolveFieldValue.ts` now falls back to a generic `common.boolean.yes`/`.no` for a boolean field with neither `options` nor `getDatum`, ahead of the plain `String(value)` fallback. `ritual`'s and `concentration`'s closures turned out to be dead code — never invoked anywhere (`SpellCard` reads the raw boolean directly, the form uses a checkbox) — so they're deleted outright rather than replaced; `attuned`'s is the one call site the generic fallback actually replaces (the magicitem admin list's Sintonia column).
  - **TD-21's "done when" criterion is now met**: no user-facing string literal remains in a component or config file. Verified in the browser, both locales: all four domains' admin list column headers, and the magic items list's Sintonia/Attunement column showing Sì/No and Yes/No correctly.

---

## Phase 3 — Deferred

### TD-14 ✅ Map POIs live only in `localStorage` — **DONE (2026-08-01, PR #57 + T6 + T7)**

`app/modules/maps/hooks/usePOIManager.ts` used to read and write POIs to `localStorage`. They were lost on browser change, could not be shared, and — most importantly — could not reference the NPCs and deities stored in Postgres. The map was an island.

**Outcome:** a `poi` Prisma model (polymorphic `linkedType`/`linkedId`, no per-type FK — see [SPEC-002](./specs/002-map-poi-persistence.md) §6) plus `createPoi` / `updatePoi` / `deletePoi` / `fetchPois` Server Actions, all auth-guarded and Zod-validated. `usePOIManager` now writes through them with optimistic state instead of `localStorage`; the POI edit form gained a type-selector + entity-selector pair to link a POI to exactly one NPC or deity; the marker popup gains a "View NPC"/"View deity" link when a link is present. Full task breakdown, edge cases and the resolved design questions (global scope, manual optimistic state over `useOptimistic`) are in [SPEC-002](./specs/002-map-poi-persistence.md).

**Specified 2026-07-31 in [SPEC-002](./specs/002-map-poi-persistence.md) — Agreed.** Two decisions there depart from the one-line fix above and are worth reading before touching this further:

- **The entity link is polymorphic, not a relation per type.** `linkedType` + `linkedId` hold exactly one link (never an NPC _and_ a deity), so adding locations, dungeons or treasure later costs a `LINKABLE_ENTITY_TYPES` entry rather than a migration. The price is no database-level foreign key — referential integrity for the link lives at the Zod boundary, as `category` already does.
- **POIs are global to the instance, not user-scoped.** One DM authors one shared world; per-DM scoping arrives for every entity at once with multi-campaign support.

**Shipped in PR #57 (T1–T5):** the `poi` table and migration; `buildPoiCreateSchema`/`buildPoiUpdateSchema`; `createPoi`/`updatePoi`/`deletePoi`/`fetchPois`/`fetchLinkableEntities` Server Actions; `usePOIManager` rewritten for optimistic writes against Postgres; `MapPOIPanel`'s type/entity selector pair. See SPEC-002 §10 for what each task settled — the polymorphic-link resolution degrading a stale reference to unlinked, the image-space (not geographic) coordinate bounds, the client-id-stability and per-POI operation-serialisation fixes in the hook.

**T6 done:** the Leaflet popup (`usePOIManager.createMarker`) now shows a "View NPC" / "View deity" link when a POI has a resolved `linkedType`/`linkedId`. There is no per-entity detail route for NPCs or deities — both are flat list pages — so the link uses the metadata layer's existing exact-match `?id=` filter (`getQuery.ts`), the same mechanism every `PageType` already supports; `LinkableEntityTypeConfig` gained a `path` field (`linkable-entities.ts`) to hold each type's list-page base. e2e coverage: `e2e/map-poi-link.spec.ts`. One thing that test surfaced: `WorldMap.tsx` — the component actually mounted at `/dashboard/geography`, not the unused `MapMain.tsx` — has `MapSearchBar` commented out, so `MapPOIPanel` is reachable only via the right-click "Add to My Places" flow; there's no way to browse or delete an existing POI once you've navigated away from it. Pre-existing MVP gap, not introduced here.

**Still open — T7:**

- **T7 — docs closeout.** This entry, plus a final read-through of `ARCHITECTURE.md`'s data model section and `ROADMAP.md`'s Phase 3 item, to confirm they still match what actually shipped.

### TD-18 ✅ `copy-webpack-plugin` forces webpack — **DONE (2026-07-22)**

**Outcome:** `pnpm build` succeeds for the first time, on Turbopack, and dev and production now use the same bundler.

It was _not_ the free win this item predicted. Removing the `webpack` hook exposed a second, unrelated failure underneath it: the build had never got far enough to reveal it, because the webpack/Turbopack conflict aborted first.

**The second failure — worth knowing, because it will bite someone locally.** Turbopack could not resolve `@prisma/client/runtime/query_compiler_fast_bg.postgresql.mjs`. That file does not exist; the installed runtime ships `query_compiler_bg.postgresql.mjs`, without the `_fast` infix. The cause was a **stale `generated/prisma`** left over from an earlier Prisma version. `pnpm prisma generate` fixed it in one command. CI never hits this — every job regenerates the client — so it is purely a local trap, and the error message points at Turbopack rather than at the real cause.

**Correction (same day).** The claim that `pnpm build` passes was verified against a local database that happened to be running, and that verification was too weak. In CI, with no Postgres and a placeholder `DATABASE_URL`, the build compiled and then failed prerendering `/dashboard`: the overview page had no dynamic input, so Next was baking it at build time and `fetchCardData`'s Prisma calls hit `ECONNREFUSED`. Fixed by marking the page `force-dynamic` — which it should have been regardless, since the cards are live record counts that would otherwise freeze at build time. Reproduced locally with the database stopped, both before and after.

**Verified:** all nine files in `public/leaflet/images/` are still served by the production server (HTTP 200, byte sizes matching disk). Five are the Leaflet originals the plugin used to copy and are byte-identical to `node_modules/leaflet/dist/images`; the other four (`map-basic`, `map-dark`, `map-satellite`, `poi-bg`) are project assets that were never the plugin's output and share the directory by accident. All nine are tracked in git, which is why deleting the copy step changes nothing.

Removing `next.config.ts`'s `require()` calls also took 11 warnings off TD-22.

---

### TD-18 (original description) 🟢 `copy-webpack-plugin` forces webpack

`next.config.ts` uses a `webpack` hook to copy Leaflet marker images into `public/`. Because `dev` runs with `--turbopack` but `build` does not, dev and production use different bundlers — a real source of "works in dev, breaks in prod" bugs.

**Fix:** the images are _already present_ in `public/leaflet/images/` (the plugin has run and its output was committed), so this is close to a free win: delete the `webpack` hook from `next.config.ts`, uninstall `copy-webpack-plugin`, and add `--turbopack` to the build script. Verify the markers still render, then commit.

---

### TD-22 ✅ Lint warnings surfaced by TD-05 — **DONE (2026-07-29): 293 → 0**

**Outcome:** `pnpm lint` reports **zero warnings and zero errors**, and every rule the _Severity policy_ block downgraded is back to `error` in `eslint.config.mjs` — a regression now fails the gate instead of quietly growing the count. This closes the item TD-05 opened when switching the linter on first turned up 293 findings.

**Where it lived:** repo-wide, concentrated in the metadata/query layer (closed by TD-08/TD-09) and `app/modules/maps/` (closed here). The last 71 warnings, fixed 2026-07-29, broke down as:

- **21 `no-floating-promises` / `no-misused-promises`**, 13 files, mostly `app/modules/maps/`. Two distinct patterns:
  - **Self-catching fire-and-forget** (16 sites): an async setup function inside a `useEffect` (`setupGeoJSON`, `initializeMap`, `setupMarker`, `setupTileLayer`, `fetchCountryInfo`, `fetchCountries`) or an async handler passed to a prop/ref typed `() => void` (`handleCopyCoordinates`, `onCountrySelect`, `onImport`, `handleDelete`, `handleLocationFound`) already wraps its body in `try/catch` — the promise itself never rejects, so the fix is `void` at the call site (or a sync wrapper around the ref, for `useGeolocation`). No behaviour change.
  - **Genuine unhandled rejections** (5 sites): `useMapMarkers.addMarker`, `useMeasurement.startMeasurement`, `usePOIManager.createMarker`, and `WorldMap`'s `initializeMap` all did `await import("leaflet")` with **no** surrounding `try/catch` — a failed dynamic import (or, for `useMapControls.toggleFullscreen`, a rejected `requestFullscreen()`/`exitFullscreen()`) would have been genuinely silent: no toast, no console, nothing, exactly as this item predicted. Each now has its own `try/catch` (or `.catch`) with a `console.error`, matching the sibling `Leaflet*` components.
- **The rest (50 warnings)**: mostly `no-unsafe-*` from `any`-typed `await response.json()` / `JSON.parse()` results and Leaflet's own loosely-typed event objects, plus a scattered `no-unsafe-function-type` (`Function` used as a prop type — retyped to the real call signature, e.g. `BaseButton.onClick: () => void`, `Modal.setIsOpen: Dispatch<SetStateAction<boolean>>`), `unbound-method` (Vitest's `vi.mocked(prisma.spells.findUnique)` tearing a typed-but-mock method off its object — a known false positive, now scoped off in `__test__/**` with a documented reason, plus three real call sites in app code fixed by not destructuring `const { replace } = useRouter()`), `no-unsafe-enum-comparison` (`SortButton.sortOrder` and `Patrono.gradoPatrono` were `string`/`number` compared against an enum member — retyped to the enum they actually hold), and a handful of `no-unnecessary-type-assertion` / `require-await` / `await-thenable` cleanups.

**One deliberate suppression, not a fix.** `WorldMap.tsx`'s `initializeMap` effect keeps a targeted `eslint-disable-next-line react-hooks/exhaustive-deps` with an inline reason: the effect reads `currentImage` and ends by calling `setCurrentImage`, so adding either to the dependency array would re-run it every time it sets that state — an infinite re-render loop, not a lint nit. Fixing it for real needs a ref-based rewrite of that state, which is out of scope for a lint pass on a component CLAUDE.md already flags as a "thin MVP... will wire more of it up over time." `e2e/map.spec.ts`'s "switching world swaps the map image" test covers this path and would have caught a loop.

Verified against a running dev server: the geography map loads, world-switching swaps the artwork, fullscreen toggles, and the admin spell list's search and column sort (`search.tsx` / `SortableHeader.tsx`, touched by the `unbound-method` fix) still filter and reorder correctly — no console errors in any of it. `pnpm lint` / `pnpm typecheck` / `pnpm test` (173 tests) / `pnpm format:check` all green. No regression tests added for the promise-handling fixes specifically — this is error-handling hygiene on existing behaviour, not new behaviour, and "a dynamic `import()` rejects" isn't practically reproducible without mocking the module loader.

**Previously, re-measured 2026-07-27: 89 warnings, 0 errors.** Two rules are back to `error` — `no-unused-vars` and, since TD-08 step 4, `no-explicit-any`. What remained was concentrated in `app/modules/maps/`: the `no-unsafe-*` family around the vendored Leaflet code and 13 floating promises, which are latent bugs rather than style. The four domain forms, which held 48 of these when this item was written, held none.

**Re-measured 2026-07-25: 165 warnings, 0 errors.** TD-08 steps 2–3 (typed metadata keys and query layer) took out most of the `no-unsafe-*` mass, and PR #25/#26 cleared `no-unused-vars` entirely — that rule is an `error` again, the first one returned from the severity block. Current distribution:

| Rule                                         | Count | Owner     |
| -------------------------------------------- | ----- | --------- |
| `@typescript-eslint/no-unsafe-assignment`    | 32    | TD-09     |
| `@typescript-eslint/no-unsafe-member-access` | 25    | TD-09     |
| `@typescript-eslint/no-unsafe-call`          | 24    | TD-09     |
| `@typescript-eslint/no-unsafe-argument`      | 21    | TD-09     |
| `@typescript-eslint/no-floating-promises`    | 14    | **TD-22** |
| `@typescript-eslint/no-unsafe-function-type` | 10    | TD-09     |
| `@typescript-eslint/no-unsafe-return`        | 8     | TD-09     |
| `@typescript-eslint/no-misused-promises`     | 7     | **TD-22** |
| `@typescript-eslint/no-explicit-any`         | 6     | TD-08     |
| `react-hooks/immutability`                   | 4     | TD-09     |
| everything else (9 rules, ≤3 each)           | 14    | **TD-22** |

**Where they now live matters more than the total.** 48 of the 165 — 12 apiece — are in the four domain forms (`DeityForm`, `MagicItemForm`, `PngForm`, `SpellForm`), fed by the loosely-typed page-manager hooks. Another ~30 are in `app/modules/maps/`, almost all floating promises. So the remaining `no-unsafe-*` backlog is **TD-09's to clear, not TD-08's** — the metadata and query layers are typed now. TD-08 step 4 (flip `no-explicit-any` to error) is gated on the component collapse, not on more metadata work.

The original 282-warning distribution, for reference:

| Rule                                               | Count | Files | Owner             |
| -------------------------------------------------- | ----- | ----- | ----------------- |
| `@typescript-eslint/no-unsafe-assignment`          | 50    | 17    | TD-08             |
| `@typescript-eslint/no-unused-vars`                | 44    | 19    | **TD-22**         |
| `@typescript-eslint/no-unsafe-call`                | 29    | 14    | TD-08             |
| `@typescript-eslint/no-explicit-any`               | 28    | 17    | TD-08             |
| `@typescript-eslint/no-unsafe-member-access`       | 28    | 12    | TD-08             |
| `@typescript-eslint/no-unsafe-argument`            | 21    | 11    | TD-08             |
| `@typescript-eslint/no-floating-promises`          | 14    | 12    | **TD-22**         |
| `@typescript-eslint/no-base-to-string`             | 12    | 2     | TD-08             |
| `@typescript-eslint/restrict-template-expressions` | 11    | 1     | TD-08             |
| `@typescript-eslint/no-unsafe-function-type`       | 10    | 9     | TD-08             |
| `@typescript-eslint/await-thenable`                | 9     | 5     | **TD-22**         |
| `@typescript-eslint/no-unsafe-return`              | 9     | 8     | TD-08             |
| `@typescript-eslint/no-misused-promises`           | 7     | 5     | **TD-22**         |
| `react-hooks/immutability`                         | 4     | 4     | **TD-22** / TD-09 |
| `@typescript-eslint/no-require-imports`            | 4     | 3     | TD-18             |
| `import/no-anonymous-default-export`               | 3     | 3     | **TD-22**         |
| `@typescript-eslint/unbound-method`                | 3     | 3     | **TD-22**         |
| `@typescript-eslint/require-await`                 | 2     | 2     | **TD-22**         |
| `@typescript-eslint/no-unsafe-enum-comparison`     | 2     | 2     | TD-08             |
| `react-hooks/exhaustive-deps`                      | 2     | 2     | **TD-22**         |
| `@typescript-eslint/no-unused-expressions`         | 1     | 1     | **TD-22**         |

**Roughly 170 of the 293 are the `no-unsafe-*` family plus `no-explicit-any`** — all one problem wearing six hats, and all downstream of the loose typing TD-08 exists to fix. Do not grind through them by hand; do TD-08 and re-measure.

What genuinely belongs to this item, in priority order:

1. **`react-hooks/immutability` (4).** Each page-manager hook does `page.id = pageItem.id`, mutating a value returned from `usePageManager`. Direct state mutation — React is not guaranteed to see it, and it is the kind of bug that shows up as "the form sometimes saves against the wrong record". Fix needs a test. TD-09 collapses these four hooks into one, so coordinate.
2. **`no-floating-promises` (14) and `no-misused-promises` (7).** Almost entirely `app/modules/maps/`. A rejected promise here fails silently — no toast, no console, nothing. Note the irony: the maps module is the codebase's quality bar in structure, and its async handling is the weakest part of the app.
3. **`no-unused-vars` (44).** Mostly dead imports (`lusitana` in three admin pages, `redirect` in `createMagicItem`, `render`/`screen` in a test) and two unexported interface declarations. Cheap deletions, in the spirit of _prefer deleting to adding_.
4. **`await-thenable` (9).** `await` applied to non-promises — the defensive `await searchParams` in every `fetchFilteredX`. Harmless today and load-bearing for the Promise-passing pattern in the admin pages, so decide the pattern first (TD-09), then clean up.
5. **`SearchParams.ts` declares an interface with no export.** Not a lint rule, found alongside these: a `.ts` file with no import or export is a global script, so the type leaks into every file as an ambient global. That is why `SpellList.tsx` references it without importing it, and why a second, different `SearchParams` type can live in `validateParams.ts` without a name collision being obvious. Give it an `export`, then fix what breaks.

**Done when:** every rule in `eslint.config.mjs`'s severity block is back to `error` and `pnpm lint` still exits 0. Delete the block, not the rules.

---

### TD-23 ✅ The single migration has drifted from the schema — **DONE (2026-07-26)**

**Outcome:** `prisma/migrations/20260726093000_add_spells_nome_drop_tutorial_tables/` patches the drift forward. On a clean database `prisma migrate deploy && pnpm db:seed` now runs green, and `prisma migrate diff --from-config-datasource --to-schema ./prisma/schema.prisma` reports **"No difference detected."** — the migration history reproduces the schema, which is what this item asked for.

**A corrective migration, not a regenerated one.** This item said the clean fix was to regenerate from the schema, and deferred it to TD-11 because that means dropping and recreating the database. With the drift measured, a third option was better than either: patch forward. No reset, no data risk, no waiting for TD-11 — which now adds its timestamps and indexes as an ordinary migration on top.

**The drift was twice what this item recorded.** Comparing column _names_ finds two problems; `prisma migrate diff` finds four:

| #   | Drift                                                                     | Recorded before? | Fails the seed?            |
| --- | ------------------------------------------------------------------------- | ---------------- | -------------------------- |
| 1   | `spells.nome` missing                                                     | ✅               | ✅ — this is what broke CI |
| 2   | `customers`, `invoices`, `revenue` — tutorial tables the schema never had | ✅               | ✗                          |
| 3   | Eight `deities` columns `VARCHAR(255)` where the schema says `Int`        | ✗                | ✗                          |
| 4   | `png.descrizione` `NOT NULL` where the schema says `String?`              | ✗                | ✗                          |

Rows 3 and 4 are the interesting ones: they never fail anything, so nothing surfaces them until something depends on the migration reproducing the schema. Row 3 is the same set of fields TD-08 step 1 found declared as integers carrying `defaultValue: ""` — they were strings once, the schema moved on, the migration did not. **Lesson worth keeping: `diff <(column names) <(column names)` is not a drift check. `prisma migrate diff` is.**

**Verified** on a throwaway database in the same Postgres container, so the development data was never touched: create → `migrate deploy` → `db:seed` → 4 spells → `migrate diff` clean → drop.

**Consequence:** the `e2e` job's `continue-on-error` is gone. Phase 1 has its fifth gate.

**Note for a machine set up with `db push`** (which is what the README describes, and what every developer here has): `_prisma_migrations` is empty there, so `migrate deploy` would try to re-apply everything onto tables that already exist. If you ever switch a local database to the migration path, baseline it first with `prisma migrate resolve --applied`. Unchanged by this item — it was already true with one migration.

The original description follows.

---

### TD-23 (original) 🟠 The single migration has drifted from the schema

**Where:** `prisma/migrations/20251126152855_resetio/migration.sql` vs `prisma/schema.prisma`
**Found:** 2026-07-22, when TD-03 turned the `test` job green and CI's pipeline reached the `e2e` job for the first time.

`prisma migrate deploy` applies the one committed migration, then `pnpm db:seed` fails:

```
column "nome" of relation "spells" does not exist
```

The migration does not reproduce the schema. Two drifts, enumerated by diffing every table:

1. **`spells` is missing its `nome` column.** The migration's `CREATE TABLE "spells"` has all 15 columns except `nome`, which the schema declares (`nome String`). It is the only column drift — `deities`, `magicitems`, `png` and `users` match the schema exactly. The seed inserts `nome`, so it dies on the first spell.
2. **Three tutorial tables the schema never had.** The migration still creates `customers`, `invoices` and `revenue` — Next.js Learn leftovers, the same tutorial origin TD-06 cleaned out of the code. They are harmless (nothing references them) but they are noise in the one artefact that is supposed to _be_ the schema.

**Why it stayed hidden.** The README sets the database up with `prisma db push`, which syncs the schema directly and never reads the migration. Every developer machine and the earlier manual login/build checks used that path, so the migration has never actually run. CI's `e2e` job is the only place that uses `prisma migrate deploy`, and it only started reaching that step once `test` went green.

This is the migration-side twin of the naming note already in TD-16 (`20251126152855_resetio` is not a descriptive name). The clean fix is to regenerate the migration from the current schema — but that is a destructive database operation (drop + recreate), so it needs explicit confirmation per CLAUDE.md rule 6, and it belongs with **TD-11**, which changes the schema anyway (timestamps, indexes). Doing it before TD-11 means doing it twice.

**Interim:** the `e2e` job cannot pass regardless — Playwright is not installed and there are no specs (see TD-03). Marking it `continue-on-error` until it is real keeps `main`'s CI honestly green instead of red on a job nobody can satisfy yet.

**Done when:** `prisma migrate reset && prisma migrate deploy` on a clean database produces a schema the seed runs against without error, and the migration contains no table absent from `schema.prisma`.

---

### TD-24 ✅ Playwright E2E harness — **DONE (specs 2026-07-25, CI gate 2026-07-26)**

**Outcome:** Playwright is installed, `pnpm test:e2e` runs **26 passing specs in ~15s** against a real database, and the eight flows from TESTING.md §E2E exist. Step 5 is done too: **`continue-on-error` is gone and the `e2e` job blocks**, which took closing TD-23 first — the job used to die at `pnpm db:seed`, before Playwright was ever invoked.

**Structure.** `auth.setup.ts` logs in once and saves `storageState`; every spec but `auth.spec.ts` starts authenticated. `auth.spec.ts` runs in its own signed-out project. One worker, no parallelism — the specs share one database and the CRUD ones write to it.

**It found a real bug on its first green run — see [[TD-27]].** That is the argument for the whole item: `getQuery` has 18 unit tests and none of them could see it, because the defect is a mount effect in a component, not a query.

**Four things the written plan got wrong, all found by running it:**

1. **`request.newContext()` inherits the project's `storageState`.** `validation.spec.ts` created an "anonymous" context to assert a 401 and got a 200 — it was signed in. Read as a missing auth guard; the guard was fine (`curl -X DELETE` with no cookies returns 401). **That test also deleted the record it aimed at.** A spec that exercises a destructive endpoint must only ever target a record it created itself. The 401 assertion now lives in `auth.spec.ts`, in the signed-out project, against an id that cannot exist.
2. **`validation.spec.ts` cannot assert "empty required field → error".** Every string validator is a bare `z.string()`, so an empty `nome` is valid and saving it is correct behaviour — see TD-02, which leaves tightening them open as a product decision. The spec covers the boundary that does reject: malformed `:id` → 400.
3. **`pagination.spec.ts` cannot navigate pages.** Page size is 30, the seed inserts 4–5 rows per domain, so every list is one page. It asserts the half that carries the risk instead — header count equals rendered rows, which is TD-12's regression test at the UI level.
4. **`a11y.spec.ts` asserts no _new kind_ of violation, not zero.** Measured today: `link-name` ×4 on every page (the icon-only pencil links in the sidebar have no accessible name), plus `color-contrast` on the lists and `aria-toggle-field-name` on the spell form. A zero-violation gate would be red on arrival — the failure mode TD-05's severity policy exists to avoid.

**Two selector traps worth knowing before touching these specs:**

- The element carrying `role="dialog"` is Headless UI's `<Dialog>` root, `position: relative` with `fixed` children — **no bounding box, so Playwright reports it hidden.** Assert on something inside it. Scoping (`dialog.getByLabel(…)`) is fine, that is DOM containment.
- The dialog title renders **twice**: `Modal` emits a `<DialogTitle>` h2 and each domain form emits its own h1 with the same text. A heading query inside the dialog is a strict-mode violation. Worth cleaning up with TD-09.

**Local runs mutate the development database.** The CRUD specs create, edit and delete real rows; they use timestamped names and clean up after themselves, but a run interrupted mid-test leaves an `E2E …` record behind. A dedicated E2E database (or the `docker-compose.test.yaml` service TESTING.md §Integration already calls for) is the right fix and is not in this item.

**Still to do, none of it blocking:** add Firefox and WebKit once the suite has proven stable; give the suite its own database rather than pointing it at development data. (The `fixme` is gone — TD-27 is fixed.)

The original description follows.

---

### TD-24 (original) 🟠 Playwright E2E harness and the eight critical-flow specs

**Where:** the `e2e` job in `.github/workflows/ci.yml`; a new `e2e/` directory; `playwright.config.ts`
**Decision:** [ADR-0002](./adr/0002-testing-stack.md) · **Plan:** [TESTING.md §E2E](./TESTING.md)
**Blocked by:** TD-01 (auth guards) and TD-02 (validation)

This item exists because the E2E layer was previously scheduled only in `ROADMAP.md` (Phase 1, step 8) with a `—` in the debt column, and was absent from the execution order below — scheduled in one document and invisible in the other. It also reconciles a contradiction: the Phase 1 exit criteria name `typecheck && lint && test && build`, which do not include E2E, yet the `e2e` job sits in the workflow. Both are now consistent: **the four gates block; `e2e` is `continue-on-error` until this item lands.**

**Why it is blocked, not just late.** Four of the eight specs in TESTING.md — `auth.spec.ts`, `validation.spec.ts`, and the `-crud` specs' delete steps — assert behaviour that TD-01 and TD-02 create and change. Writing them first means writing them against flows that are about to move: an `auth.spec` that logs in and reaches a page proves nothing while every mutation is still unauthenticated, and a `validation.spec` needs the field errors TD-02 introduces. So this is the **last task of Phase 1**, after TD-01 and TD-02, not a thing to rush before them.

**Scope**

1. `pnpm create playwright` (it is interactive — do it locally, commit the result). Config per TESTING.md §Migration step 6: `testDir: "./e2e"`, `webServer` on `pnpm dev`, `baseURL`, `trace: "on-first-retry"`.
2. Re-add `test:e2e` / `test:e2e:ui` scripts (removed in TD-03 when they had nothing to run).
3. The eight specs in TESTING.md §E2E, `getByRole`/`getByLabel` throughout so they double as accessibility assertions.
4. Cache Playwright browsers in CI (the job already has the cache step scaffolded).
5. **Delete `continue-on-error: true` from the `e2e` job** — the job blocks again, and the Phase 1 exit criteria gain their fifth gate.

**Note:** the `e2e` job also currently fails at the seed step because of TD-23. That must be fixed for the job to go green, but it is a separate cause with its own item — do not conflate the two.

**Done when:** the eight specs pass in CI against a real Postgres, `continue-on-error` is gone, and `ROADMAP.md` step 8 references this ID instead of `—`.

---

### TD-25 ✅ An unreachable database surfaces as an opaque UI error — **DONE (2026-07-27)**

**Outcome:** a stopped Postgres announces itself in the terminal, once, at startup, instead of being discovered mid-render by whichever page queries first.

`instrumentation.ts` — Next's one-shot startup hook — runs `SELECT 1` through the existing client. On a refused connection it prints the host, the port and the command that starts it. It never blocks startup and never runs in the request path: an unreachable database is reported and the server carries on.

**Verified in all three states**, without touching the development database — the connection string was pointed elsewhere rather than the container stopped:

| State                           | Result                              |
| ------------------------------- | ----------------------------------- |
| Nothing listening on the port   | the actionable message, and `false` |
| The real database               | silent, `true`                      |
| Reachable but wrong credentials | the driver's own message, quoted    |

And end to end: `next dev` with an unreachable URL is _Ready in 309ms_, prints the message after, and still serves `/login` with a 200. The message appears once, not per request.

**Two guards in the hook, both load-bearing:** it returns early on the edge runtime, where the Prisma client and `pg` do not exist, and during `next build` — CI builds with a placeholder `DATABASE_URL` pointing at nothing, and checking there would print a frightening, meaningless warning on every green build. Both confirmed: a build against an unreachable URL prints nothing.

**The kind of failure is now in the type system.** `DatabaseUnreachableError` (503) is distinct from `DatabaseError` (500), chosen by `toDatabaseError` via `isConnectionFailure`. The distinction cuts both ways, and a test asserts it does: a constraint violation stays a 500. TD-13 made the cause visible; this makes the _kind_ visible, which is what lets a message say "start the database" rather than "something went wrong".

**A wording bug this caught in itself.** The first version of the non-connection branch suggested `prisma migrate deploy` for any failure that was not a refused connection. Running it against wrong credentials produced _password authentication failed_ under a suggestion to migrate. It now quotes the driver's message and lists the common causes rather than guessing one.

**The dashboard boundary distinguishes the two — in development.** `app/dashboard/error.tsx` said "Something went wrong!" for everything; it now recognises an unreachable database and names the command. In production Next replaces a server error's message before it reaches a client boundary, leaving only `digest`, so the specific text is a development-only affordance. That is the case that matters for a self-hosted app whose owner runs it, and the startup check covers the terminal in both modes. Recorded rather than papered over.

The original description follows.

---

### TD-25 (original) 🟡 An unreachable database surfaces as an opaque UI error

**Where:** `app/lib/connections/prisma.ts`, `app/ui/dashboard/cards.tsx`, every `fetch*` in `app/lib/data/`
**Related but not the same:** TD-13 (make the message carry its cause) · TD-02b step 5 (validate env vars)

**Observed 2026-07-22.** With Postgres stopped, opening `/dashboard` produced a React error boundary and a console full of `react-dom-client` frames, whose only project-specific line was:

```
Error: Failed to fetch card data.
    at fetchCardData (fetchCardData.ts:21:11)
```

Nothing in the browser said _connection refused_, or _nothing is listening on 5432_, or _start docker-compose_. The real cause reached `console.error` on the server terminal and was then thrown away. Diagnosing it meant checking `docker ps` by hand.

**Why this is not already covered.** TD-13 fixes the _message_ — preserve `{ cause }` so the error says `ECONNREFUSED` instead of a generic string, and that alone would have made this a ten-second diagnosis. But TD-13 is reactive: you still find out mid-render, once a page happens to query. And TD-02b step 5 validates that `DATABASE_URL` is _present and well-formed_ — which it was. A correct connection string pointing at a stopped server passes every check we have planned.

The gap is that nothing verifies the database is actually **reachable**, at the one moment where saying so is cheap and useful: startup.

**Fix**

1. Do TD-13 first — it is the larger share of the value, and this item is thin on top of it.
2. Add a dev-time connectivity check: on server start (or first Prisma use), attempt `SELECT 1` and, on failure, log one actionable line naming the host, the port and the command that starts it — instead of letting the first page render be the messenger.
3. Keep it out of the request path in production: a per-request health check is a cost, not a feature. Dev-only, or a one-shot check at boot.
4. Consider surfacing it in the UI through TD-10's notification channel rather than only an error boundary, so a stopped database reads as "database non raggiungibile", not "Application error".

**Explicitly not in scope:** retries, connection pooling or a readiness endpoint. This is about _saying what is wrong_, not about surviving it.

**Done when:** starting the app with Postgres stopped produces one clear log line naming the unreachable host and how to start it, and the dashboard shows a message that distinguishes "database down" from "query failed".

---

### TD-26 ✅ `sottoclassi` / `circolo` duplication — **DONE (2026-07-22)**

**It was not a copy-paste bug, it was a concept that converged.** Spells were first meant to be grouped into homebrew _circoli_; the design later followed D&D 5e and used subclasses for that job. The `circolo` column kept its name and quietly changed meaning, and `sottoclassi` was left behind as an unused twin — same options, same `getDatum`, its own state never created.

The data settles it: `circolo` is populated on every spell with real multi-value arrays; `sottoclassi` is empty apart from one test row.

**Resolved by:** relabelling the live field to **"Sottoclassi"** (it holds subclass ids, so the UI now says so) and deleting the duplicate from the metadata, `pagesConfig`, the `Spell` interface, the page manager, `createSpell`, the seed data and `SpellMetaField`. The `circolo` column and its data are untouched; renaming the identifier is TD-19's, and dropping the orphaned `sottoclassi` column goes with TD-11's migration work.

**`Circolo.ts` is deliberately kept** although nothing imports it — 23 thematic circles the DM intends to revisit. Annotated in the file and recorded in CLAUDE.md so no cleanup pass removes it.

The original description follows.

---

### TD-26 (original) 🟡 `sottoclassi` and `circolo` share one state in the spell page manager

**Where:** `app/lib/hooks/spells/useSpellPageManager.ts`

```ts
[SpellMetaField.sottoClassi]: { setter: setCircolo, value: circolo },
[SpellMetaField.circolo]:     { setter: setCircolo, value: circolo },
```

There is no `sottoclassi` state at all — both fields read and write `circolo`. Editing one would change the other, and a spell's subclasses would be saved as its school.

**Not currently reachable:** `SpellForm` does not render the `sottoclassi` control, so nothing exercises the broken wiring today. It is a loaded gun rather than a live bug, which is why it is filed rather than hot-fixed.

**Decide before fixing:** whether `sottoclassi` should have its own state and control at all. The field exists in the schema, the interface and the metadata, but no form ever sets it — so the honest options are to wire it properly _or_ to drop the field. That is a product call, not a typing one. Found while typing the metadata keys (TD-08).

---

### TD-27 ✅ The spells list applies a hidden "Bardo" filter on mount — **DONE (2026-07-26)**

**Fix:** deleted the mount effect in `app/ui/spells/SpellLibrary.tsx`, along with the now-unused `useFilterController` import. Nothing replaced it — the effect had no purpose that survived inspection, and the list is correct without it: loading `/dashboard/spells` leaves the URL alone, and a level filter now produces `?livello=N` and nothing else.

`e2e/filtering.spec.ts` lost its `fixme` and gained the assertion that catches a regression: after clicking a level filter, `classi` must be absent from the URL.

The original description follows.

---

### TD-27 (original) 🟠 The spells list applies a hidden "Bardo" filter on mount

**Where:** `app/ui/spells/SpellLibrary.tsx:18`
**Found:** 2026-07-25, by the first green run of TD-24's `filtering.spec.ts`

```ts
const { onFilter } = useFilterController(SpellMetaField.classi);

useEffect(() => {
  onFilter(0); // classi = 0 → "Bardo"
}, []);
```

The component mounts and immediately filters the list by the **first class in the options array**, rewriting the URL to `?classi=0&page=1`. Nothing asked it to. The user sees the full list render and then collapse to Bardo spells, and every subsequent filter click composes with a class filter they never chose — click "2° Livello" and the page asks for `livello=2 AND classi=0`, which matches nothing in the seeded data and renders an empty list under two highlighted filter buttons.

**Reproduce:** load `/dashboard/spells`, click any level button, watch the URL. Expected `?livello=2`; actual `?livello=2&classi=0` (or `?classi=0` alone if the effect wins the race). Confirmed by hand in the browser, independently of Playwright.

**Why no existing test caught it.** `getQuery` has 18 unit tests and they all pass: the query layer is doing exactly what it is asked. The wrong _request_ is composed in a component effect, which only an end-to-end assertion can see. This is the clearest evidence in the repo for why TD-24 was worth doing.

**Related:** the same file carries the `react-hooks/exhaustive-deps` warning counted in TD-22 (`onFilter` missing from the dependency array) — the lint warning and this bug are the same line.

**Fix:** work out what the effect was for and almost certainly delete it. If some default filter really is wanted, it belongs in the page's initial search params, not in a mount effect that fights the URL. Then delete the `test.fixme` in `e2e/filtering.spec.ts`, which documents this and skips because of it.

**Done when:** loading the spells list leaves the URL alone, a level filter produces `?livello=N` and nothing else, and `filtering.spec.ts` runs without the fixme.

---

### TD-28 ✅ The seed inserted explicit ids without advancing the id sequence — **DONE (2026-07-26)**

**Fix, and it is the DM's, not the one filed below.** The original entry proposed calling `setval` after seeding. The better question was why the ids were there at all: seed records are records _to be created_, so their id should come from the database exactly as it does for a record created through the UI. The `id` field is gone from all five files in `app/seed/initial-data/`, and nothing calls `setval` anywhere — the sequences are correct because Postgres generated every value itself.

**What that cost, and how it was paid.** The seed's idempotency came from `skipDuplicates` colliding on the primary key, which worked _only_ because the ids were fixed. Without them, `skipDuplicates` has nothing to collide on (`nome` is not unique) and a second run would duplicate every record. `prismaSeed.ts` now checks for an existing record by `nome` before creating — the same matching rule `db:import` uses — and `users` by `email`, which is unique in the schema.

**Verified on a throwaway database:** migrate → seed → 16 records; seed again → 0 created, counts unchanged; every sequence equal to its table's `max(id)`; and an insert that lets the database choose the id succeeds, which is the case that used to fail.

The workaround this bug caused in `app/seed/importLibrary.ts` — a `resyncIdSequence` call before each import — has been deleted along with it. A database seeded by an older checkout still carries the broken sequences and needs a one-off repair per table:

```sql
SELECT setval(pg_get_serial_sequence('"deities"', 'id'),
              GREATEST(COALESCE((SELECT MAX(id) FROM "deities"), 0), 1));
```

The original description follows.

---

### TD-28 (original) 🟠 The seed inserts explicit ids without advancing the id sequence

**Where:** `app/seed/prismaSeed.ts` and every file in `app/seed/initial-data/`
**Found:** 2026-07-26, while importing the DM's real library

Every seed record carries an explicit `id` (spells get 45, 47, 54, 90; deities 1, 15, 16, 18, 19, 21). Postgres only advances a `SERIAL` sequence when it generates the value itself, so after seeding the sequence still sits at 1 while ids far above it are already taken. The next insert that lets the database choose asks for id 1, then 2, and fails:

```
Unique constraint failed on the fields: (`id`)
```

**This is user-facing, not just a script problem.** It was measured on the development database: `deities` held ids up to 21 with its sequence at 1, so the first "Nuova divinità" submitted from the UI would have failed. `spells` had the same shape until enough inserts walked the sequence past the seeded ids — which is the worst version of the bug, because it fixes itself after a handful of failures and so reads as "it broke once, then it was fine".

**Fix:** after seeding, set each sequence past the highest id — the statement `app/seed/importLibrary.ts` already carries as `resyncIdSequence`:

```sql
SELECT setval(pg_get_serial_sequence('"spells"', 'id'),
              GREATEST(COALESCE((SELECT MAX(id) FROM "spells"), 0), 1));
```

Alternatively drop the explicit ids from the seed data and let the database assign them; that changes what `skipDuplicates` means for re-runs, so it is the larger change of the two.

**Done when:** a freshly seeded database accepts a record created through the UI in every domain, with a test covering it.

---

### TD-29 ✅ The loading skeleton was the tutorial's invoices table — **DONE (2026-07-27)**

**Where:** `app/ui/skeletons.tsx`, and the four admin pages that use it

`TableSkeleton` was still the Next.js Learn placeholder, headed **Customer · Email · Amount · Date · Status · Edit**. Those are literal strings in the markup, so a screen reader announced an invoices table on a page of spells every time one streamed in. TD-06 cleaned the tutorial out of the code and missed this, because visually it is just grey blocks — the words are only in the header row and in the accessibility tree.

**Found by it interfering with a test.** A `getByRole("columnheader")` probe during streaming returned the tutorial's six headers instead of the real ones. A decorative placeholder that outranks real content in a role query is a good sign it should not be in the tree at all.

**Fixed three ways:**

- `aria-hidden="true"` on the wrapper. A loading placeholder has nothing to tell assistive technology — the real table announces itself when it arrives.
- No text at all: header cells are shimmer blocks now, like the body always was.
- It takes a `pageType` and reads its column count from `listConfig`, so the placeholder has the same shape as the table replacing it. It used to render six columns for every domain, against the spells table's four, and the layout jumped when the data landed.

7 tests cover it, including one per domain asserting the count matches `listConfig` and one asserting the tutorial words are gone.

---

### TD-30 ✅ Four list pages wrapped a `<Suspense>` that could never trigger — **DONE (2026-07-27)**

**Outcome:** the four public list pages stream. `app/ui/components/EntityLibrary.tsx` is the server half that awaits the query and hands the rows to the domain's client library — the same split `EntityList` already used on the admin side. The pages no longer await the rows at all.

**Measured, not assumed.** Streaming the HTML of `/dashboard/spells` with a session cookie:

| In the response          | Byte        |
| ------------------------ | ----------- |
| Page title               | 2.252       |
| Skeleton (`aria-hidden`) | 17.459      |
| First card               | **122.261** |

The shell and the placeholder are in the first chunk; the 361 cards arrive 104 KB later. Before, the page awaited everything before returning any JSX, so the fallback could not appear in the output at all.

**The fallback is also the right shape now.** These pages render cards and fell back to `TableSkeleton`; `LibrarySkeleton` renders full-width bars like the cards it replaces. The mismatch had gone unnoticed precisely because the fallback never rendered.

**Also removed:** `itemCount`, a prop all four libraries declared and none read.

**Not changed:** the page still awaits its count before the shell renders, because `ListPage` needs it for both the header text and the pagination control. That is a real remaining serialisation, but a smaller one — one aggregate rather than every row — and moving it would mean restructuring the header.

The original description follows.

---

### TD-30 (original) 🟡 Four list pages wrap a `<Suspense>` that can never trigger

**Where:** `app/dashboard/{spells,png,deities,magicitems}/page.tsx`
**Found:** 2026-07-27, while fixing TD-29

Each of the four public list pages does this:

```tsx
const fetchedItems = await fetchFilteredSpells(searchParams);
…
<Suspense fallback={<TableSkeleton />}>
  <SpellLibrary itemCount={itemCount} items={fetchedItems || []} />
</Suspense>
```

The page awaits the query itself, then passes the result down. Nothing inside the boundary suspends, so **the fallback never renders** — the page simply blocks until the data is ready, and the boundary is decoration. The admin pages get this right: `EntityList` awaits its own fetch, so it genuinely streams.

Compounding it, the fallback is a _table_ skeleton for a page that renders _cards_.

**Fix:** move the fetch into the library component, as `EntityList` does, so the boundary earns its place — or delete the boundary and be honest that the page blocks. The first is better: these pages now query a 361-spell library.

**Done when:** either the fallback is reachable and shaped like the content it replaces, or the `<Suspense>` is gone.

---

### TD-31 ✅ Hydration mismatch logged throughout the E2E run — **DONE (2026-07-29)**

**Where:** `app/lib/utils/data/sortSelectOptions.ts`
**Found:** 2026-07-29, reading TD-15's CI log

The original guess in this entry — Italian date formatting diverging between server and client locale — was wrong; there is no date formatting on the affected component at all. The actual cause was a shared mutable array:

`PageMeta.options` (declared once per field in `app/lib/config/<domain>/<domain>Meta.ts`) is not copied as it flows outward — `pageMetaFields.ts` spreads each domain meta shallowly, and `InputComponent.tsx` assigns `result.options = pageMetaFields[fieldName].options` by reference. Every consumer of a given field's options — a form's `<Select>` and a list's `SelectButtonery` filter buttons alike — held the _same_ array object, e.g. `levels` from `app/lib/config/spells/levels.ts`.

`sortSelectOptions` sorted that array with `optionList.sort(...)`, which mutates in place and returns the same reference. The first time a spell form server-rendered its level `<Select>`, that call permanently re-sorted the shared `levels` array alphabetically by label for the rest of the Node process — "1° Livello" through "9° Livello" before "Trucchetto", since digits sort before letters. Every subsequent server-rendered `/dashboard/spells` request then handed `SelectButtonery` this corrupted order, while the client's own bundle still held the original, unsorted array — hence the mismatch: server said "1° Livello" where the client said "Trucchetto".

This was never a merely cosmetic hydration flake: it was a real production bug, silently reordering a shared piece of metadata state across unrelated requests on the same server process, independent of SSR.

**Fix:** `sortSelectOptions` now sorts a copy — `[...optionList].sort(...)` — leaving `PageMeta.options` untouched. Regression test in `sortSelectOptions.test.ts` asserts the input array is unchanged after the call.

**Done when:** a full `pnpm test:e2e` run produces no hydration error in the `[WebServer]` output, and the cause is recorded here. ✅ root cause fixed and covered by a unit test; a full `pnpm test:e2e` re-run to confirm the CI log is clean was not part of this change — see note in the PR.

---

### TD-32 ✅ The E2E job spent nine minutes a run installing fonts — **DONE (2026-07-29)**

**Where:** the `e2e` job in `.github/workflows/ci.yml`
**Found:** 2026-07-29, reading a run whose `Install Playwright system deps` step took 9m14s

The job cached Playwright's browsers correctly and then gave the saving straight back:

```yaml
- name: Install Playwright browsers
  if: cache-hit != 'true'
  run: pnpm exec playwright install --with-deps chromium

- name: Install Playwright system deps
  if: cache-hit == 'true' # ← so this ran on every build, cache hit included
  run: pnpm exec playwright install-deps chromium
```

`install-deps` was the entire cost, and its own output shows it was pointless. Every library Chromium actually needs — `libnss3`, `libgbm1`, `libatk1.0-0t64`, `libcups2t64`, `xvfb` — reported `is already the newest version`, because the `ubuntu-latest` image ships them. The only new packages were 21 MB of fonts (`fonts-ipafont-gothic`, `fonts-wqy-zenhei`, `fonts-tlwg-loma-otf`, `xfonts-cyrillic` …), unpacking to 80 MB and triggering a fontconfig rebuild — so that Playwright could render Japanese, Chinese, Thai and Cyrillic text that this app never displays.

**Outcome:** both `--with-deps` and the `install-deps` step are gone. A cache hit now does no apt work at all; a cache miss downloads the Chromium binary and nothing else. If a future runner image drops one of those libraries, Chromium fails loudly on launch — a one-line failure is a better trade than nine minutes of apt on every run.

**Left undone, deliberately:** the cache key is `playwright-${{ runner.os }}-${{ hashFiles('pnpm-lock.yaml') }}`, so **any** dependency change — and most have nothing to do with Playwright — evicts the browser cache and pays the download again. Keying on the resolved `@playwright/test` version instead would be stabler. Small, real, and separable from this fix.

---

### TD-33 ✅ The Italian identifiers TD-19 missed — **DONE (2026-07-30)**

**Outcome:** all sixteen identifiers renamed, one pure-rename commit (`fd8f3fa`), SHA added to `.git-blame-ignore-revs` in a follow-up commit — the same two-commit discipline TD-19 used. `pnpm typecheck && pnpm lint && pnpm format:check && pnpm test` all green (173/173 unit tests), no behaviour change.

**One claim in the original writeup did not hold up:** `app/ui/deities/DeityCard.tsx` does not import any of these sixteen identifiers. It matched the discovery grep only because two of its JSX label strings happen to read `"Astro associato"` and `"Tarocco"` — Italian UI copy, not code referencing the enums. That copy is correctly untouched. The real importers were `Deity.ts`, `app/seed/initial-data/deities.ts`, and the seven config files (`celestialBodies.ts`, `celestialPlanes.ts`, `locationList.ts`, `deityMeta.ts`, `npcMeta.ts`, plus the two renamed config consts' own cross-imports of `FazioneItem`/`FactionItem`).

**Worth knowing for the next mechanical rename:** the naive approach — `sed` with `\b` word-boundary patterns, several `-e` clauses combined in one invocation — silently dropped the identifier substitution in three separate files while its adjacent path-string substitution in the same invocation succeeded, with no error. Plain non-anchored substitution (`s/Astro/CelestialBody/g` etc.), one identifier per invocation, worked every time. The fix that actually caught it was the `Done when` grep below, re-run after the edits — not a visual diff read, which would have shown the still-Italian local binding names as plausible-looking code.

The original description follows, unchanged, per the register's convention of keeping dated records intact.

---

### TD-33 (original) 🟡 The Italian identifiers TD-19 missed

**Where:** `app/lib/definitions/enums/{deities,geography,tarocchi}/`, `app/lib/config/{deity,npc}/`, `app/lib/definitions/interfaces/npc/FazioneItem.ts`
**Found:** 2026-07-30, by a documentation audit checking TD-19's completion claim against the tree
**Decision:** [ADR-0005](./adr/0005-english-identifiers.md) — unchanged; this is unfinished work under it, not a revision of it

[[TD-19]] reports that "every TypeScript/Prisma identifier is English". **Sixteen are not**, across 14 files and one directory. Two of them are named in TD-19's own list of completed enum renames (`Circolo`→`Circle`, `Tarocco`→`TarotCard`) and were never actually renamed.

These are live exported identifiers, not just filenames — imported by `app/lib/definitions/interfaces/deities/Deity.ts`, `app/seed/initial-data/deities.ts` and several config files (the original claim that `app/ui/deities/DeityCard.tsx` was an importer was wrong — see Outcome above).

| Current                                           | Suggested                                    | File                                            |
| ------------------------------------------------- | -------------------------------------------- | ----------------------------------------------- |
| `Circolo`                                         | `Circle`                                     | `enums/deities/Circolo.ts`                      |
| `Astro`                                           | `CelestialBody`                              | `enums/geography/Astro.ts`                      |
| `Luogo`                                           | `Location`                                   | `enums/geography/Luogo.ts`                      |
| `PianoEsistenza`                                  | `PlaneOfExistence`                           | `enums/geography/PianoEsistenza.ts`             |
| `ResidenzaDivina`                                 | `DivineResidence`                            | `enums/geography/ResidenzaDivina.ts`            |
| `Zona`                                            | `Zone`                                       | `enums/geography/Zona.ts`                       |
| `Tarocco`                                         | `TarotCard`                                  | `enums/tarocchi/Tarocco.ts`                     |
| `SignificatoTarocco`                              | `TarotMeaning`                               | `enums/tarocchi/SignificatoTarocco.ts`          |
| `tarocchi`                                        | `tarotCards`                                 | `config/deity/tarcocchi.ts` — **also misspelt** |
| `coloriMagia`                                     | `magicColors`                                | `config/deity/coloriMagia.ts`                   |
| `allineamenti` · `AllineamentoObject`             | `alignments` · `AlignmentObject`             | `config/npc/allineamenti.ts`                    |
| `dominiAllineamenti` · `DominiAllineamentiObject` | `alignmentDomains` · `AlignmentDomainObject` | `config/npc/dominiAllineamenti.ts`              |
| `fazioni`                                         | `factions`                                   | `config/npc/fazioni.ts`                         |
| `FazioneItem`                                     | `FactionItem`                                | `interfaces/npc/FazioneItem.ts`                 |

Plus the directory `app/lib/definitions/enums/tarocchi/` → `tarot/`.

**Why TD-19 missed them, which is the part worth keeping.** These are option-list and lookup data, reached through `getDataLabel(list, value)` rather than through the metadata key path TD-19 followed field by field. Renaming a type or a const is entirely internal, so nothing failed to compile and no test went red — the two signals that caught TD-19's genuine misses. `Circolo` has no importers at all, so it had no compile pressure whatsoever. **A rename is only as complete as the mechanism verifying it**, and TD-19's verification was the compiler and the suite.

**It is currently partial in the way CLAUDE.md warns is worse than none.** `config/npc/fazioni.ts` declares `const fazioni: FazioneItem[]` while importing the successfully renamed enum `Faction`. `config/deity/` holds English `deityLevels.ts`, `deityTypes.ts`, `energyElements.ts` and `traditionTypes.ts` beside Italian `coloriMagia.ts` and `tarcocchi.ts`. A reader cannot tell which convention the directory follows, which is the cost this item exists to remove.

**Why this is S and 🟡, where TD-19 was L and 🟠.** TD-19's danger was the string-keyed metadata layer: a missed literal silently stopped a filter. Nothing here is string-keyed. Every identifier in the table is a type or a binding, so the compiler verifies each rename completely — `pnpm typecheck` going green _is_ the proof, which it never was for TD-19.

**Enum values stay Italian**, exactly as TD-19 decided: `Luogo.CustodiVerdi = "Circolo druidico di Valleferro"` is campaign content and is not touched. Only the identifier changes.

**Fix**

1. Rename the eight enums and their files; the directory `tarocchi/` → `tarot/`.
2. Rename the five config consts and the three interfaces; fix the `tarcocchi.ts` → `tarotCards.ts` misspelling in the same move.
3. Keep it one pure-rename commit with no behaviour change, and add the SHA to `.git-blame-ignore-revs` — the same discipline TD-19 used.

**Done when:** `grep -riE "circolo|luogo|zona|astro|tarocc|allineament|fazion|residenz|piano" app --include="*.ts" --include="*.tsx"` returns only enum _values_, `@map` arguments and UI copy; `pnpm typecheck && pnpm lint && pnpm test` green.

---

### TD-34 ✅ Every CI action pinned to a deprecated Node 20 runtime — **DONE (2026-07-31)**

**Where:** `.github/workflows/ci.yml`, `package.json` `engines`
**Found:** 2026-07-31, from a GitHub Actions warning on the `Upload Playwright report` step

> Node 20 is being deprecated. This workflow is running with Node 24 by default.

**The warning is not about `NODE_VERSION`, and that is the part worth recording.** The workflow has two unrelated Node versions and only one of them was visible in the file:

| Runs                                   | Declared in                                        | Was |
| -------------------------------------- | -------------------------------------------------- | --- |
| `pnpm install`, `build`, `test`, `e2e` | `env.NODE_VERSION` in this workflow                | 22  |
| the JavaScript of each action itself   | `runs.using` inside that action's own `action.yml` | 20  |

The second is not configurable from here — it ships with the tag you pin. All five actions sat at `@v4`, and every `v4` declares `using: node20`. GitHub was already overriding it to node24, so nothing was broken; the warning announced that the override would not last.

The pins had drifted badly in the meantime — `@v4` against `v7.0.1` current for `checkout` and `upload-artifact`, `v7.0.0` for `setup-node`, `v6.1.0` for `cache`, `v6.0.9` for `pnpm/action-setup`.

**Outcome:** `checkout@v7`, `setup-node@v7`, `upload-artifact@v7`, `cache@v6`, `pnpm/action-setup@v6`, all on `node24`; `NODE_VERSION` 22 → 24; `engines.node` `>=22` → `>=24`.

**Two things checked rather than assumed:**

- `setup-node@v5` made package-manager caching automatic when `package.json` has a `packageManager` field — which this one does. The explicit `cache: pnpm` was **kept anyway**: it is still a supported input in v7, and relying on implicit detection for something that silently degrades to "no cache" is not worth the two saved lines.
- `cache@v5+` and `upload-artifact@v5+` require Actions Runner ≥ `2.327.1`. Irrelevant here — `ubuntu-latest` is hosted and well past it. It would matter on a self-hosted runner.

**Consequence for a developer on Node 22:** `pnpm install` prints `WARN Unsupported engine: wanted {"node":">=24"}` and **proceeds** — no `.npmrc`, so `engine-strict` is unset and defaults to off. Verified, not assumed. Upgrading local Node to 24 clears it.

**Left undone, deliberately:** no `.nvmrc`. It would pin local Node the way `packageManager` pins pnpm, and is a genuine gap now that `engines` and the runner agree on 24 — but it is a separate decision about developer setup, not part of unbreaking CI.

---

### TD-35 ✅ E2E specs assert hardcoded copy instead of reading the message catalogue — **DONE (2026-07-31)**

**Outcome:** every `e2e/*.spec.ts` file now imports `messages/it.json` and resolves catalogue-sourced `getByRole`/`getByLabel`/`getByText` assertions from it (`messages.common.auth.submit`, `messages.spells.form.createTitle`, etc.) instead of a hand-copied literal. `common.list.count`'s template (`"{filtered} di {total} {item} trovati"`) is used to build the two count-parsing regexes in `filtering.spec.ts` and `pagination.spec.ts`, so a re-translation of that template can't silently desync the parser. `a11y.spec.ts`'s keyboard-focus test also had its `/Modifica|Delete|Reset/` regex rebuilt from the catalogue — `"Delete"` was a dead branch that never matched the real Italian button text (`"Elimina"`); it's replaced with the real value. Left as literals, deliberately: seeded/DM-authored content the specs control (`"Gork"`, `"Dardo"`), Next.js's own built-in 404 strings in `not-found.spec.ts`, and the vendored maps module's hardcoded English (`"Add Marker"`, `"Copy Coordinates"`, `"Map context menu"` in `MapContextMenu.tsx`) — none of those come from `messages/it.json`.

**Verified:** all ten touched specs pass individually (`auth`, `auth.setup`, `deities-list`, `filtering`, `pagination`, `npc-crud`, `spells-crud`, `map`, `a11y`); full unit suite (177 tests) green; `pnpm typecheck` and `pnpm lint` clean.

**Where:** `e2e/*.spec.ts` — every `getByRole(..., { name: "..." })`, `getByLabel("...")` and `getByText(/.../)` that targets translated UI copy.
**Found:** 2026-07-31, fixing two CI failures on the [[TD-21]] branch. TD-21 correctly wired the login button and the delete-confirmation dialog to `next-intl` — they had been hardcoded English (`"Log in"`, `"Delete"`, `"This operation can't be undone"`) even under the old all-Italian UI. Once translated, they render `"Accedi"` / `"Elimina"` / `"Questa operazione non può essere annullata"` under the Italian default locale, and the specs — which predate the catalogue — still asserted the old strings. Two separate CI rounds were needed to find both: the second (a regex, `/can't be undone/i`) survived a first grep pass that only matched quoted string literals.

**Why this is real debt, not a one-off typo.** Every e2e spec locates elements by their rendered Italian text — 20+ string literals across the suite, cross-checked in this session against `messages/it.json`. None of them import the catalogue; they duplicate its values by hand. `messages/it.json` can now change a value — a copy edit, a future re-translation — and nothing catches the mismatch except an E2E run turning red with a timeout that gives no hint the cause is copy, not behaviour. That is exactly what happened here twice in one afternoon.

**Fix, roughly:** import `it.json` (or the specific keys under test) in the specs that assert translated copy, and resolve `getByRole(..., { name: messages.common.form.delete })` instead of a literal. Structural copy (role names, headings, button labels) benefits most; content the DM authored (spell/NPC names created by the test itself) stays a literal, since that is data the spec controls, not catalogue copy.

**Worth weighing before starting:** `next-intl`'s message objects are typed, so a renamed key becomes a compile error in the specs too — the same protection `messages/messages.test.ts` (TD-21) already gives production code. The trade-off is that e2e specs currently read as self-contained user journeys with visible Italian text; resolving copy through key lookups makes them slightly more abstract to read, in exchange for surviving a copy change.

**Done when:** every `getByRole` / `getByLabel` / `getByText` assertion that targets catalogue-sourced UI copy reads it from `messages/it.json` (or a small typed helper over it) rather than a literal; `pnpm test:e2e` still green.

---

### TD-36 ✅ `proxy.ts` matcher let `.jpg` through the auth/i18n gate, breaking every map tile — **DONE (2026-08-01)**

**Found:** while taking the map screenshot for ROADMAP Phase 2, item 14 (see TD-17). The four custom tile images under `public/maps/*.jpg` rendered as blank grey tiles in the browser — `/maps/mondo-materiale.jpg` came back 404. `curl -L` on the same URL showed why: it 307-redirected to `/login?callbackUrl=...`. Every request through `proxy.ts` runs the i18n rewrite and the auth check; the matcher was meant to skip static assets, but its exclusion list only covered `.png`:

```
"/((?!api|_next/static|_next/image|favicon.ico|.*\\.png$).*)"
```

Any `.jpg` (the four map tiles) went through the gate instead of straight to the file. Once through, next-intl's rewrite doesn't correspond to a real file, and the request 404s — invisible in a normal click-through, since a broken `<img>` inside a Leaflet tile layer just shows as empty grey.

**Fix:** the matcher's negative-lookahead now excludes `.jpg` and `.jpeg` alongside `.png`: `.*\\.(?:png|jpg|jpeg)$`.

**Regression test:** `proxy.test.ts` (new, at repo root next to `proxy.ts`) compiles `config.matcher[0]` into the same regex Next.js would and asserts a `.jpg` path is excluded, a `.png` path is excluded, and a real page route (`/dashboard/geography`) still isn't — i.e. it fails without the fix and passes with it. `next-intl/middleware` and `next-auth/jwt` are mocked in the test so importing `proxy.ts` doesn't pull in their ESM builds, which don't resolve under Vitest's module graph.

**Why this sat unnoticed:** nothing exercised `proxy.ts` before — no test imported it, and the E2E map spec (`e2e/map.spec.ts`) presumably asserts on POIs and controls rather than the tile images actually painting, so a grey background didn't fail CI. `pnpm typecheck && pnpm lint && pnpm test` all green throughout; the bug was only visible by looking at the rendered map.

---

## Coverage hardening and Phase 3 — TD-37 through TD-73

**Moved here on 2026-08-08**, in the same operation and for the same reason as the 2026-08-01 split described in this file's header: every item below is closed, and `TECH_DEBT.md` had grown back to 703 lines — long enough that the two genuinely open items in it (TD-63, TD-74) were hard to find, and one of them had gone missing from the summary table entirely.

Two things are worth knowing before reading on:

- **The write-ups keep their "(original)" problem framing** alongside their resolution, unedited, exactly as the TD-01–TD-36 block above does.
- **The "Recommended execution order" block at the end is historical and was already known to be unreliable** — its own maintenance note (2026-07-30) records that it had drifted to showing 9 items done when 21 were. It is kept because it shows the sequencing reasoning, not because its checkboxes can be trusted. The summary table in `TECH_DEBT.md` is, and always was, the authority on what is done.

---

## Coverage hardening — TD-37 through TD-43

**Opened 2026-08-01.** Every audit-era correctness item is closed; TD-36 was the last bug this project knew about. What remains is that `docs/ROADMAP.md`'s Phase 2 exit criterion — coverage above 70% — was never actually met. The register said "Phase 2 is complete" while the roadmap's own exit-criteria line said "at 22% — the one criterion still far off"; both were reading the same number and drawing different conclusions. **A test suite that hasn't looked at most of the code cannot promise the code is right — this is drift between what the register claims and what CI actually checks, the exact failure mode `docs/TESTING.md`'s "coverage is a diagnostic, not a goal" line exists to prevent.**

These seven items are one coverage pass, split by area so each stays a single-session unit, in the order `docs/TESTING.md` §2's own target table implies: the auth/DB boundary first (an unverified login path is a security question, not a polish one), then the data layer, then presentation-only code last. **No item here changes behaviour** — every one adds tests against what the code already does. If a test reveals the code does the wrong thing, that becomes its own bug-fix item, not scope creep on the coverage item that found it.

Figures below are from a live `pnpm test:coverage` run on 2026-08-01, not from the (now corrected) stale 22% figure in `docs/TESTING.md`.

### TD-37 ✅ `authenticate()` and `app/lib/connections/**` are 0% covered — **DONE (2026-08-02)**

**Outcome:** all four files this item named are now covered — `app/lib/connections/**` reads 100% lines / 83.33% branches, and `app/lib/actions.ts` and `app/lib/actions/search/useClearSearchParams.ts` (the real name of the "`searchParams.ts`" this item's write-up pointed at) are both at 100%. Test suite grew 267 → 283.

- `__test__/auth/authenticate.test.ts` (6 tests) — the three outcomes the plan named (success, `CredentialsSignin`, any other `AuthError`), plus that `logServerIssue` fires only for the `AuthError` cases and that a non-`AuthError` rethrows rather than being swallowed. `next-auth`'s own barrel import pulls in `next/server`, which vitest/jsdom cannot resolve, and `@auth/core` (where `AuthError`/`CredentialsSignin` actually live) is a transitive dependency pnpm does not hoist — so `next-auth` is mocked with minimal local classes reproducing the one property the code reads (`error.type`), rather than importing the real ones.
- `app/lib/connections/checkDatabaseReachable.test.ts` (6 tests) — the actual filename (this item's write-up said `dbReachable.ts`). Covers the success path, a connection failure naming host and port, the documented port-5432 default, an unset/malformed `DATABASE_URL` degrading to a named message rather than throwing, and a non-connection failure (e.g. a missing relation) logging the underlying message instead of the "nothing is listening" copy. Follows `createPoi.test.ts`'s documented pattern of a direct hoisted mock reference rather than `vi.mocked(prisma.$queryRaw)`, which trips `unbound-method`.
- `app/lib/connections/prisma.test.ts` (3 tests) — the singleton itself, previously untested and invisible in the coverage table for an unrelated reason (see below): the adapter is built from the validated `DATABASE_URL`, the client is constructed with that adapter, and the global-caching behaviour (reused across module reloads outside production) actually reuses rather than reconstructing.
- `app/lib/actions/search/useClearSearchParams.test.ts` (1 test) — the hook clears search params by replacing the current pathname.

**A display bug found on the way, not fixed here.** `app/lib/actions.ts` (a flat file) sits beside `app/lib/actions/` (a directory) — the exact "flat file beside a directory of the same name" pattern `CLAUDE.md`'s decision log already forbids. It doesn't break anything at runtime, but it breaks `pnpm test:coverage`'s human-readable table: the row for `app/lib/actions.ts` is silently dropped from the printed output entirely (confirmed present and at 100% in `coverage/coverage-summary.json`, just never rendered in the text table). Filed as a follow-up rather than fixed here, since a rename is a mechanical, unrelated change that belongs in its own commit. **Resolved 2026-08-02, same day, in `8093b41`** — `authenticate()` moved to `app/lib/actions/authenticate.ts`; the directory-shadowing flat file is gone.

**Where:** `app/lib/actions.ts` (the `authenticate` Server Action bound to the login form), `app/lib/connections/prisma.ts` (the singleton every data function imports), `app/lib/connections/checkDatabaseReachable.ts` (TD-25's startup check — the original write-up below calls it `dbReachable.ts`), `app/lib/actions/search/useClearSearchParams.ts` (the write-up calls it `searchParams.ts`).

The original write-up follows for context.

---

### TD-37 (original) 🟠 `authenticate()` and `app/lib/connections/**` are 0% covered

**Where:** `app/lib/actions.ts` (the `authenticate` Server Action bound to the login form), `app/lib/connections/prisma.ts` (the singleton every data function imports), `app/lib/connections/dbReachable.ts` (TD-25's startup check), `app/lib/actions/search/searchParams.ts`.

**Why this is first, not the data layer.** Every other auth-adjacent path already has tests — `requireSession`/`requireApiSession` (`__test__/auth/session-guards.test.ts`), the eight mutation guards, the four DELETE endpoints. `authenticate()` is the one gap in that set: the function that turns a submitted credential into a session in the first place is currently unverified by anything except `e2e/auth.spec.ts`, which checks the user-visible outcome, not this function's own branches (wrong password, unknown email, NextAuth throwing `CredentialsSignin` vs. an unexpected error). `dbReachable.ts` is TD-25's fix for a real incident (an unreachable Postgres surfacing as an opaque React error) — untested since the day it landed.

**Plan:** mock `next-auth`'s `signIn` and Prisma's `user.findUnique` the way `mutationGuards.test.ts` already mocks Prisma; cover the three outcomes `authenticate()` distinguishes (success, bad credentials, unexpected throw) and that each produces the right return value for the form to render. For `dbReachable.ts`, mock the `SELECT 1` call to fail and assert the log line names the host/port, per TD-25's own "done when".

**Done when:** `app/lib/actions.ts` and `app/lib/connections/**` are at or above the 90% `app/lib/data/**` target — they are the same trust tier.

---

### TD-38 ✅ Data-layer `fetch*`/`get*Count` untested for deities, magicitems, npc — **DONE (2026-08-02)**

**Outcome:** `app/lib/data/**` reads 93.75% statements / 93.61% lines, above the 90% target. Test suite grew 322 → 348 (26 new tests across 10 files). All three previously-0% domains (`deities`, `magicitems`, `npc`) are now at 100% for `fetchFiltered*`/`get*Count`/`delete*ById`, and `spells/getSpellsCount.ts` (the one outlier) is covered too.

- Three tests per domain, mirroring `fetchFilteredSpells.test.ts`: a well-formed row parses, a malformed one throws `DatabaseError` rather than returning bad data, and a Prisma failure is wrapped rather than leaking a raw driver error. Rows are built generically from `entityFieldKeys(pageType)` + `fieldMeta[key].defaultValue` — the same fixture `buildEntitySchema.test.ts` already uses to prove `buildResultSchema` accepts a real row — instead of one hand-written literal per domain, so a field renamed in the metadata can't silently desync the fixture from the schema it is meant to exercise.
- One test per domain for `get*Count`, which also exercises `getItemsCount.ts` (the shared function all four wrappers call, previously 0% despite being on the "already covered" side of TD-38's write-up).
- Four tests per domain for `delete*ById`: deletes an existing row, 404s a missing one without deleting, and wraps both a lookup failure and a delete failure in `DatabaseError`.

**The plan's "throws without a session" case for `delete*ById` does not apply, and was not added.** Unlike `deletePoi` (a Server Action that calls `requireSession()` directly, since POI deletion has no route handler), `deleteDeityById`/`deleteMagicItemById`/`deleteNpcById` are internal helpers with no auth check of their own — per TD-01's note, the guard lives at the DELETE route handler that is these functions' only caller, not in the functions themselves. Asserting a guard that isn't there would have been testing a behaviour the code doesn't have.

**Where:** `app/lib/data/deities/{fetchFilteredDeities,getDeitiesCount,deleteDeityById}.ts` and the equivalent triplets under `app/lib/data/magicitems/` and `app/lib/data/npc/` — all at 0%. `app/lib/data/spells/getSpellsCount.ts` is the one outlier that's also 0%; everything else in `spells` is covered.

The original write-up follows for context.

---

### TD-38 (original) 🟠 Data-layer `fetch*`/`get*Count` untested for deities, magicitems, npc

**Where:** `app/lib/data/deities/{fetchFilteredDeities,getDeitiesCount,deleteDeityById}.ts` and the equivalent triplets under `app/lib/data/magicitems/` and `app/lib/data/npc/` — all at 0%. `app/lib/data/spells/getSpellsCount.ts` is the one outlier that's also 0%; everything else in `spells` is covered.

**Why:** `app/lib/data/**` is the project's own stated highest-value tier (90% target, "the risky part" per `docs/TESTING.md` §2) and sits at 83% today only because these four domains' count/fetch functions were never included when `getQuery.test.ts` and the mutation suites were written — `getQuery.ts` itself (the shared query builder all four call into) is already at 91%. This isn't four new test strategies, it's the existing `fetchFilteredSpells`/`getSpellsCount` pattern applied to three more domains that use the identical shape.

**Plan:** mirror `app/lib/data/spells/fetchFilteredSpells.test.ts` for the three missing domains — same mocked-Prisma approach already proven there. `deleteDeityById`/`deleteMagicItemById`/`deleteNpcById` need the same "throws without a session" case `mutationGuards.test.ts` already asserts for every `create*`/`update*`.

**Done when:** `app/lib/data/**` reads ≥90% lines in the coverage report, matching `docs/TESTING.md` §2's target.

---

### TD-39 ✅ Pure functions in `app/lib/utils/**` at 51%, cheapest real coverage available — **DONE (2026-08-02)**

**Outcome:** `app/lib/utils/**` reads 100% lines, above the 95% target. Test suite grew 348 → 393 (45 new tests across 9 files).

- `filterByMeta.test.ts` (10 tests) — no filter, case-insensitive search term, no match, an array-type meta filter, a scalar meta filter via equality, a search term combined with a meta filter (both must match), an empty-array filter value ignored, a negative numeric filter value ignored, a non-array/non-numeric field value under an array filter, and the default empty `meta` argument.
- `generatePagination.test.ts` (4 tests), `getOptionColorClass.test.ts` (3), `getSearchParam.test.ts` (7, against real `SpellMetaField` metadata rather than a stub — an integer, an array field both serialized and bare, a string, a boolean, an unknown field, and an invalid value), `isArrayEmpty.test.ts` / `isObjectArray.test.ts` (table-driven, matching the existing validator style) — one test file each, table-driven per the plan.
- `resolveFieldValue.test.ts` — the one branch nothing in the app actually reaches (every declared field has `options`, a `getDatum`, or is boolean) needed a stub `PageMeta` rather than real config, to exercise the bare `String(value)` fallback. `renderRichText.test.tsx` — a one-line component, covered with a plain render assertion.
- `sortByField/index.test.ts` — extended from one `test()` block asserting three cases to nine, covering descending order, case sensitivity on and off, equal elements, a custom `sortedValues` order, and non-array input.

**Not touched:** `isKeyOfItem.ts`, `isNumberArray.ts`, `isStringArray.ts`, `isValidDataArray.ts`, `isValidDataObject.ts`, `isValidFunction.ts`, `isValidString.ts`, `elementExists.ts`, `createEmptyArray.ts`, `getDataLabel.ts`, `parseSerializedArray.ts`, `resolveOptions.ts`, `sortSelectOptions.ts` — all were already at or near 100%, covered indirectly through component tests (`TextInput.test.tsx`, `renderFieldValue.test.ts`, etc.) rather than a dedicated suite of their own.

**A few filenames in the original write-up don't exist under those names** — `getPagination.ts` is `generatePagination.ts`, `cssColorClass.ts` is `getOptionColorClass.ts`. Same drift TD-37's write-up had; noted rather than silently worked around.

The original write-up follows for context.

---

### TD-39 (original) 🟡 Pure functions in `app/lib/utils/**` at 51%, cheapest real coverage available

**Where:** `filterByMeta.ts`, `getPagination.ts`, `getSearchParam.ts`, `cssColorClass.ts` — all 0%; `isArrayEmpty.ts`/`isObjectArray.ts`/`isStringArray.ts` at 0–50%; `sortByField` at 80%.

**Why:** `docs/TESTING.md` §2 sets this tier's target at 95% precisely because these are "trivial to cover" — no I/O, no mocking, table-driven `it.each` the way `isValidString`/`isNumberArray` already are. It's the highest coverage-per-hour in the register; the only reason it's ranked below TD-37/TD-38 is that pure-function bugs here are lower-stakes than an unverified auth path or query builder.

**Plan:** table-driven tests per function, same shape as the existing validator suites — empty input, single item, malformed input, the documented edge case in each function's own comment (e.g. `filterByMeta`'s handling of a filter key not present in the metadata).

**Done when:** `app/lib/utils/**` reads ≥95% lines.

---

### TD-40 ✅ Metadata correctness untested — `npcMeta` 14%, `deityMeta` 25% — **DONE (2026-08-02)**

**Outcome:** `app/lib/config/**` now reads 98.55% lines (68/69), above the 80% target. Added `pageMetaInvariants.testkit.ts` — not a test file itself (excluded from vitest's `**/*.{test,spec}.*` glob), a shared `describePageMetaInvariants(suiteName, meta)` helper called once per domain — plus `deity/deityMeta.test.ts`, `npc/npcMeta.test.ts`, `spells/SpellsMeta.test.ts`, and `pageMetaFields.test.ts` for the three base fields (`id`/`name`/`description`) declared directly on `pageMetaFields.ts` rather than in a domain meta object. Each domain suite runs the shared invariants (every field has a working `validator`, every select/multiselect has a non-empty `options` list, every `getDatum` survives a representative value for its `fieldType`) plus one domain-specific assertion: every declared field key appears in that domain's `queryFields` entry, so a field that stops being filterable is caught here rather than by a user noticing a missing filter control. `magicItemMeta.ts` needed no test of its own — it was already above 80% by virtue of being exercised through TD-38's `fetchFilteredMagicItems` suite. Test suite grew 349 → 504 (`describe.each` turns one domain file into one test per field per invariant, which is the bulk of that jump).

**One lint fix the plan didn't anticipate.** `expect(field.validator.safeParse).toBeTypeOf("function")` trips `@typescript-eslint/unbound-method` — passing a method off an object as a bare reference, the same class of issue `checkDatabaseReachable.test.ts` already documents for `vi.mocked(prisma.$queryRaw)`. Fixed the same way: `expect(typeof field.validator.safeParse).toBe("function")` reads the property instead of unbinding the method.

**Where:** `app/lib/config/pageMetaInvariants.testkit.ts` (new), `app/lib/config/deity/deityMeta.test.ts`, `app/lib/config/npc/npcMeta.test.ts`, `app/lib/config/spells/SpellsMeta.test.ts`, `app/lib/config/pageMetaFields.test.ts`.

The original write-up follows for context.

---

### TD-40 (original) 🟡 Metadata correctness untested — `npcMeta` 14%, `deityMeta` 25%

**Where:** `app/lib/config/npc/npcMeta.ts` (14.28%), `app/lib/config/deity/deityMeta.ts` (25%), `app/lib/config/spells/SpellsMeta.ts` (50%), `pageMetaFields.ts` (60%).

**Why:** the metadata layer is "the core abstraction" per `CLAUDE.md` — every field declared here drives form rendering, list columns, filters and query construction in one place, which is exactly why a wrong declaration is high-blast-radius and exactly why `docs/TESTING.md` §2 sets an 80% target here despite this being declarative data, not logic. `getQuery.test.ts` already covers the query builder that _consumes_ this data; nothing asserts the declarations themselves — that every field has a matching `validator`, that `getDatum` returns what the type says, that option lists used as `defaultValue: list[0].value` are non-empty (the exact class of bug `firstOptionValue.ts` was written to prevent, per TD-20b's write-up in [`TECH_DEBT_ARCHIVE.md`](./TECH_DEBT_ARCHIVE.md)).

**Plan:** one test per domain metadata file asserting structural invariants across every declared field (validator present and matches the field's type, `getDatum` doesn't throw on a representative row, filterable fields appear in the filter list) rather than one test per field — the failure mode this guards against is a missing or wrong declaration, not a specific field's behaviour.

**Done when:** `app/lib/config/**` reads ≥80% lines.

---

### TD-41 ✅ `app/lib/hooks/**` at 52% — `useFilterController` entirely untested — **DONE (2026-08-02)**

**Outcome:** `app/lib/hooks/**` now reads 95.56% lines (43/45), above the 70% target. Added `useFilterController.test.ts` (7 tests) via `renderHook`, mocking `next/navigation`'s `useRouter`/`usePathname`/`useSearchParams` the way `useClearSearchParams.test.ts` already does — `useSearchParams` returns a real `URLSearchParams` instance so the hook's own `new URLSearchParams(searchParams)` and `.get()` calls behave exactly as they would against the real API. Covers: inactive/no value with the param absent, active with the parsed value once present, `sortValue` defaulting to ascending and reading `desc` only when the URL says so, and `onFilter` both setting the field's param (resetting `page` to `1`) and — the one branch a first pass could easily miss — removing the param instead of writing `?level=-1` when the value is the query layer's "no selection" sentinel. Test suite grew 504 → 510.

**Where:** `app/lib/hooks/useFilterController.test.ts`.

The original write-up follows for context.

---

### TD-41 (original) 🟡 `app/lib/hooks/**` at 52% — `useFilterController` entirely untested

**Where:** `app/lib/hooks/useFilterController.ts` (0%); `usePageManager.ts` is already at 92%, the pattern to follow.

**Why:** filter state is what the URL round-trips through `getQuery.ts` — a bug here produces a filter UI that silently shows the wrong count or the wrong rows, the same failure class `getQuery.test.ts`'s own top-billing ("the highest-value unit tests in the project") exists to catch on the query side. The hook that drives it from the client has no equivalent.

**Plan:** `@testing-library/react`'s `renderHook`, the same tooling already in the dev dependencies for component tests (see TD-42). Cover add/remove/clear-filter transitions and that the hook's output shape matches what `getQuery.ts` expects as input, so a future change to one side is caught by the other's tests.

**Done when:** `app/lib/hooks/**` reads ≥70% lines.

---

### TD-42 ✅ `app/ui/**` behaviour untested — domain forms/cards/libraries near 0% — **DONE (2026-08-02)**

**Outcome:** `app/ui/**` reads 60.64% lines (305/503), above the 60% target; `EntityForm.tsx`, `EntityList.tsx` and `EntityLibrary.tsx` — the three TD-09 shells "done when" names — are each at 100%. Following the plan's own priority order:

- **`EntityList.tsx`** (6 tests): dispatch to the one fetch function matching its own `pageType`, the domain empty message, one row per item with the subtitle field rendered only for domains that declare one, a header per `listConfig` column, and the edit/delete actions per row. The row-level buttons (`SortableHeader`, `DeleteButton`, `ModalButton`) are stubbed — each has its own suite below, and re-rendering them here would test their internals twice while adding nothing to what `EntityList` itself is responsible for.
- **`EntityLibrary.tsx`** (6 tests): the same dispatch shape, one test per domain plus the search-params passthrough, with the four `*Library` components stubbed for the same reason.
- **Shared buttons** `app/ui/buttons/`: `SortableHeader` (5 tests — plain label vs. filter `<Select>`, sort click writing `sort`/`fieldSort`, filter-select writing the field param), `SelectButtonery` (4), `SortButton` (2), `ModalButton` (7 — the five `modalContent` variants plus open/close/`onSave` forwarding, with `Modal` and all five domain forms stubbed), `DeleteButton` (4 — success, server-reported failure, the missing-`error`-message fallback, and a rejected `fetch`), `ResetSearchButton` (1).
- **Other shared components**: `pagination.tsx` (6 — active-page rendering, arrow disabling at both ends, the ellipsis rendering as inert text).
- **Per-domain wrappers**: `SpellForm`/`NpcForm`/`DeityForm`/`MagicItemForm` (2–3 tests each — `EntityForm` stubbed, asserting each wires the right `pageType`/copy namespace/mutations and that the field-layout `children` function renders every field the domain declares; `MagicItemForm`'s `disableUntilEdited={false}` — the one documented behavioural difference among the four — gets its own assertion), `NpcCard` (2 — collapsed vs. expanded content), `NavLinks` (3 — link/label per entry, the admin link only where `listConfig` declares one, active-page highlighting matching either the public or admin path).
- **Left as-is, deliberately:** `WorldMap.tsx` (114 lines, 0%) — `CLAUDE.md`'s "Decisions and rejected approaches" names this exact file as intentionally-unwired scaffolding; a coverage push here would lock in incomplete behaviour as if it were finished, which is what this item's own "Why" section warns against. `SpellCard`/`DeityCard`/`MagicItemCard`, the four `*Library.tsx` wrappers, `login-form.tsx`, `skeletons.tsx` and a handful of near-pure-markup components (`Spinner`, `Modal`, `sidenav`, `cards.tsx`) were left uncovered too — the 60% target was reached on the aggregate without them, which is what "done when" asks for, and `docs/TESTING.md` §2's own warning against "padding, not verification" argues against chasing markup-only components just to move the number.

**A gap in coverage tooling, not in the suite, found on the way.** Selecting a real Headless UI `Listbox` option (as opposed to just opening it, which `Select.test.tsx` already covered) throws `ReferenceError: ResizeObserver is not defined` — jsdom does not implement it. `SortableHeader.test.tsx` stubs a minimal `ResizeObserver` locally rather than adding one to `vitest.setup.ts`, since no other suite needs it yet; if a second suite hits the same gap, that is the signal to promote the stub to the global setup instead of duplicating it a third time.

**Where:** `app/ui/components/{EntityList,EntityLibrary,pagination}.test.tsx`, `app/ui/buttons/{SortableHeader,SelectButtonery,SortButton,ModalButton,DeleteButton,ResetSearchButton}.test.tsx`, `app/ui/{spells,npc,deities,magicitems}/*Form.test.tsx`, `app/ui/npc/NpcCard.test.tsx`, `app/ui/dashboard/nav-links.test.tsx`.

The original write-up follows for context.

---

### TD-42 (original) ◑ `app/ui/**` behaviour untested — domain forms/cards/libraries near 0%

**Progress (2026-08-02):** the shared form machinery is covered, following exactly the "prioritize the TD-09 shells first" plan below — `EntityForm.tsx` (9 tests: create vs. edit mode, the `disableUntilEdited` gate, submit calling `create`/`update` with the right payload shape, field errors surfacing and blocking `onSaveFinished`), `PageForm.tsx` (10 tests: save vs. delete mode, button enablement, `isSaving` copy), and all of `app/ui/forms/inputs/` — `TextInput`, `TextareaInput`, `CheckboxInput`, `FormLabel`, `InputComponent` (which resolves a real `MetaConfigKey` against live `pageMetaFields` config to the right control, rather than a fake registry). Statements coverage moved 27.4% → 29.75%, branches 19.67% → 24.4%. `EntityList`/`EntityLibrary` and the per-domain `*Card.tsx`/`*Form.tsx` wrappers remain open — this item is not done, both TD-09 shells named in "done when" are still outstanding.

**Where:** effectively all of `app/ui/{deities,npc,magicitems,spells}/`, `app/ui/components/` (`EntityList`, `EntityLibrary`, `Modal`, `pagination`), `app/ui/buttons/`. `Select` (91%), `BaseButton/getCSSClasses` (100%) and `app/ui/forms/` (above) are now covered — the pattern to extend, not a green field.

**Why last:** `docs/TESTING.md` §2 sets this tier's target lowest among app code (60%, "behaviour, not markup") and is explicit that this is supporting cast, not one of the four things a reviewer pokes at. It's also the largest single surface in the register (this is why it's sized L, not S) — TD-09 already collapsed four duplicated component quartets into `EntityList`/`EntityLibrary`/`EntityForm`, so most of this domain-specific 0% is actually the same three generic components rendered four times, and testing the generic shell once covers most of the gap rather than requiring 16 separate suites.

**Plan:** Testing Library, user-facing queries (`getByRole`, `getByLabelText`) not snapshot tests, per `docs/TESTING.md`'s existing stance. Prioritize `EntityForm`/`EntityList`/`EntityLibrary` (the TD-09 shells, highest leverage) before the thin per-domain `*Card.tsx`/`*Form.tsx` wrappers around them. Skip pure-markup components with no logic (e.g. `PageTitle.tsx`) — coverage there would be padding, not verification, exactly what `docs/TESTING.md` §2 warns against chasing.

**Done when:** `app/ui/**` reads ≥60% lines, with `EntityForm`/`EntityList`/`EntityLibrary` individually above that bar.

---

### TD-43 ✅ `app/modules/maps/**` geometry and hooks near 0% — **DONE (2026-08-02)**

**Outcome:** `app/modules/maps/lib/utils/**` + `hooks/**` (excluding `components/`) reads 56.16% lines (442/787), above the 50% target. Covered, table-driven, no Leaflet-rendering involved: `coordinates.test.ts` (100%), `validation.test.ts` (86.44%) and `maps.test.ts` (89.52%) — the last of these against the _real_ `leaflet` package rather than a stub, confirmed safe to import headlessly first (bounds/geometry math needs no DOM; only tile rendering does). On the hooks side: `useTheme.test.ts` (mocking `next-themes` directly), `useMapTileProvider.test.ts` (mocking the sibling `useTheme` hook), `useMapControls.test.ts`, `useMapContextMenu.test.ts` (a fake map with working `on`/`off` to drive open/close transitions on right-click, click-away and Escape) and `useSafeMapOperations.test.ts`, all via a hand-built `MapContext.Provider` wrapper rather than the real `MapProvider`, for direct control over the map instance each hook receives.

**Narrower than the original plan, deliberately.** `useMeasurement` (135 lines) and `useMapMarkers` (42 lines) were left uncovered: both create real Leaflet layers via `L.marker(...).addTo(map)`, and `Layer.addTo` calls into `map.addLayer`, which in a real Leaflet `Map` does DOM wiring (`_panes`, icon positioning, `viewreset` listeners) that a hand-rolled fake `addLayer` can't reproduce without re-implementing Leaflet itself. That crosses into the rendering territory this item's own "Why" section already routes to `e2e/map.spec.ts`, not Vitest — the same reasoning TD-36 established. `useGeolocation` (`navigator.geolocation`, real browser permissions flow) was skipped for the same reason: not pure logic, not worth a jsdom-mocked navigator to hit a number. The 50% target was reached without them; the aggregate, not full per-file coverage, is what "done when" asks for.

**Where:** `app/modules/maps/lib/utils/{coordinates,validation,maps}.test.ts`, `app/modules/maps/hooks/{useTheme,useMapTileProvider,useMapControls,useMapContextMenu,useSafeMapOperations}.test.ts`.

The original write-up follows for context.

---

### TD-43 (original) 🟢 `app/modules/maps/**` geometry and hooks near 0%

**Where:** `app/modules/maps/lib/utils/{coordinates,maps,validation}.ts` (all 0%) — these are the same twenty sites TD-20b's write-up names as the reason `noUncheckedIndexedAccess` initially couldn't be verified safe by test; TD-20b shipped anyway with documented non-null assertions instead, so this item is not blocking anything, it is closing the gap TD-20b left on the table. Also `app/modules/maps/hooks/` at 20% (`useMeasurement`, `useMapMarkers`, `useContextMenu`, `useMapControls` all 0%) and `app/modules/maps/components/map/**` (0%, Leaflet rendering).

**Why last:** `docs/TESTING.md` §2 sets this tier's target lowest in the whole project (50%) and says why — "Leaflet is hard to test headlessly; cover hooks and utils, not rendering." `CLAUDE.md`'s "Decisions and rejected approaches" also flags this module as partly-vendored, partly-unwired-by-design scaffolding (`WorldMap.tsx`'s unused imports are deliberate) — a blanket coverage push here risks writing tests that lock in scaffolding as if it were finished behaviour, which is not this item's job.

**Plan:** `coordinates.ts`/`maps.ts`/`validation.ts` are pure geometry functions despite living in the maps module — test them exactly like TD-39's utils, table-driven, no Leaflet needed. `useMeasurement`/`useMapMarkers`/`useContextMenu`/`useMapControls` are plain hooks and take `renderHook`, same as TD-41. **Explicitly out of scope:** rendering `LeafletMap.tsx`/`MapMarker.tsx`/`MapContextMenu.tsx` themselves — `docs/TESTING.md` already routes that coverage through Playwright's `e2e/map.spec.ts`, not Vitest, and TD-36 is the live example of why a rendering assertion in Vitest wouldn't have caught the real bug anyway (it was a middleware routing issue, invisible to a component test).

**Done when:** `app/modules/maps/lib/utils/**` and `app/modules/maps/hooks/**` (excluding `components/`) read ≥50% lines.

---

## Post-sweep scoping — TD-44 through TD-46

### TD-44 ✅ Re-measure coverage with `coverage.all: true`; re-scope the 70% gap TD-37–43 didn't close — **DONE (2026-08-02)**

**Outcome:** `coverage.all: true` is set in `vitest.config.ts`. Re-running `pnpm test:coverage` with the flag on and off, on the same commit, produced byte-identical totals — 3289 lines either way, 1667 covered, 50.68%. **The suspected blind spot doesn't exist in this repo.** Without `all: true`, the v8 provider only instruments files a test actually loads — but with 93 test files exercising a codebase this interconnected, every file under `app/**` already gets pulled in transitively (shared definitions, enums re-exported through barrels, config composed from the same modules the tests import directly). There was no invisible file to find. The flag stays on anyway, as the more correct default going forward, and because the plan's premise — "a diagnostic run against a deliberately incomplete file list is not trustworthy input" — is still true in general, just not falsified by anything this repo currently has lying around untouched.

**Corrected finding:** the two gaps the original plan flagged as "already visible even without the flag" turned out to be the whole story, not a preview of a bigger one:

- **Page-level Next.js route components** (`app/[locale]/dashboard/**`, `app/ui/geography`) — 21 files, 121 lines, plus `app/ui/geography/WorldMap.tsx` at 114 lines. 235 lines total, 0% covered, no target in `docs/TESTING.md` §2's table. Filed as **TD-45**.
- **`app/modules/maps/components/**`** (Leaflet rendering) — 19 files, 737 lines, 0% covered. This alone accounts for the maps directory's low overall score despite `lib/utils/**` + `hooks/**` clearing TD-43's 50% target on their own. Deliberately routed through `e2e/map.spec.ts` rather than Vitest (`docs/TESTING.md` already says so; TD-36 is the standing example of why a Vitest rendering assertion wouldn't have caught that bug anyway). Filed as **TD-46**.

Thresholds in `vitest.config.ts` raised to 50/50/47/50 (lines/functions/branches/statements) to match what the suite actually achieves, replacing the stale 34/32/28/34 that had drifted behind TD-37–43's own progress. Baseline recorded in `docs/TESTING.md` §1.

**Do not fold TD-45 or TD-46 into a reopened TD-42 or TD-43.** Both closed against the target they were actually given; retroactively enlarging a closed item's scope after the fact is the same class of mistake as `CLAUDE.md`'s "flat file beside a directory" entry in the Decisions log — a boundary that existed for a reason getting quietly redrawn because it was inconvenient in the moment.

### TD-45 ✅ Page-level route components have no coverage target and 0% coverage — **DONE (2026-08-04)**

**Where:** `app/[locale]/dashboard/**` (layouts, loading/error/not-found boundaries, the 13 domain `page.tsx` files under `admin/` and the plain list routes) and `app/ui/geography/WorldMap.tsx`. 22 files, 235 lines, all 0%.

**Why:** every other tier in `docs/TESTING.md` §2's coverage-targets table was sized and pushed forward by TD-37–43; this layer was never given a row, so nothing has ever pointed at it. Most of these are thin Server Components (a `page.tsx` that composes a data fetch with a layout shell) — the risky logic they call into (`fetch*`, metadata, mutations) is already covered elsewhere per TD-38/TD-40, so this is not a security gap, but it is 235 lines of the app with zero verification that the composition itself is correct (right fetch called, right component rendered, error/loading boundaries actually wired).

**Outcome:** followed the plan's "one representative test per pattern, not one per domain" — 10 new test files, 27 new tests, suite 682 → 709. Coverage 50.68% → 54.51% lines, 47.64% → 48.92% branches; `vitest.config.ts` thresholds raised 50/50/47/50 → 54/53/48/54.

- `error.test.tsx`, `not-found.test.tsx`, `(overview)/loading.test.tsx`, `layout.test.tsx` — the plain-component boundaries, each covering its own conditional logic directly (the generic-vs-unreachable branch in `error.tsx`, the reset/console.error wiring, etc).
- `(overview)/page.test.tsx` — the one page with its own shape (`dynamic = "force-dynamic"`, `CardWrapper` composition).
- `spells/page.test.tsx` — representative of the public list-page pattern (`ListPage` + `EntityLibrary`, `generateMetadata`, item-count fetch); `deities`/`magicitems`/`npc` share the same shape and are not duplicated.
- `admin/spells/page.test.tsx` — representative of the admin list-page pattern (`Search`/`BaseButton`/`ResetButton`/`EntityList`/`Pagination`); same non-duplication rationale.
- `admin/spells/new/page.test.tsx` — representative of the admin "new item" pattern (a thin client component wiring a domain form's cancel/save to `router.push`).
- `geography/page.test.tsx` — the map-switcher's own state (selected map, highlighted button), with `WorldMap`/`MapProvider`/`MapErrorBoundary` stubbed.
- `WorldMap.test.tsx` — the component's own state machine (image-overlay bootstrap effect, POI-location-selection flow, export/import), with its child map components and hooks stubbed since each already has its own suite (`app/modules/maps/hooks/*.test.ts`). **Updated 2026-08-04 (TD-46):** the file was five components / four hooks even at TD-45 time — `MapDetailsPanel`/`useMapTileProvider` and the country-search state they backed were dead code, not unwired scaffolding, and were removed in `WorldMap.tsx`'s cleanup rather than left for this suite to eventually stub. The measurement panel is wired and covered separately, by e2e (`e2e/map-measurement.spec.ts`).

### TD-46 ✅ `app/modules/maps/components/**` (Leaflet rendering) had 0% Vitest coverage — DONE (2026-08-04)

**Where:** `app/modules/maps/components/map/` — `LeafletMap.tsx`, `MapMarker.tsx`, `MapContextMenu.tsx`, `MapPOIPanel.tsx`, `MapSearchBar.tsx`, `MapMain.tsx`, `MapControls.tsx`, `MapDetailsPanel.tsx`, `MapMeasurementPanel.tsx`, and smaller supporting components. 19 files, 737 lines, 0% covered.

**Why:** `docs/TESTING.md` originally routed this through `e2e/map.spec.ts` rather than Vitest — jsdom can't meaningfully render a Leaflet map, and TD-36's bug (a middleware routing issue) is the standing example of a rendering assertion in Vitest not being where this class of bug actually shows up. That's still true for the map canvas itself, but it doesn't apply to most of this tree: `vitest.config.ts` excludes `**/e2e/**` from coverage and measures `app/**` (this directory included), so **no amount of Playwright spec here moves the coverage number** — TD-45's own `WorldMap.test.tsx` already proved these components' _surrounding UI_ (forms, lists, panel state) is perfectly testable in jsdom with the map hooks stubbed. This is by far the largest coverage gap left in the codebase — 737 lines is more than the two other items combined.

**Strategy pivot (2026-08-04).** The first three sub-slices below were e2e (`map-poi-crud.spec.ts`, `map-measurement.spec.ts`) and real, valuable user-flow verification — but they left the coverage number untouched and are not what closes this item. Going forward TD-46 is Vitest work, following `WorldMap.test.tsx`'s pattern (stub the map/Leaflet internals, test the component's own state and rendering), split into two tiers so effort goes to code that ships before code that might not:

- **Tier 1 — components `WorldMap.tsx` actually renders today:** `MapPOIPanel`, `MapContextMenu`, `MapMeasurementPanel`, `MapControls`, `LeafletMap`. 0% coverage on live code — the real gap. **✅ Done 2026-08-04** — see outcome below.
- **Tier 2 — components only `MapMain.tsx` (unused reference copy) references:** `MapSearchBar`, `MapTopBar`, `MapTileSwitcher`, `MapThemeSwitcher`, `MapUser`, `LeafletGeoJSON`, `LeafletTileLayer`, `MapDetailsPanel`. Decide cable-or-delete per component _before_ writing tests for it — testing something destined for deletion is the worst ratio on the list. `MapDetailsPanel` moved here 2026-08-04: it's no longer imported by `WorldMap.tsx` at all (see below). **✅ Done 2026-08-04** — see outcome below.

**Tier 1 outcome (2026-08-04).** Five new test files — `LeafletMap.test.tsx`, `MapContextMenu.test.tsx`, `MapMeasurementPanel.test.tsx`, `MapControls.test.tsx`, `MapPOIPanel.test.tsx` —46 new tests, suite 709 → 755. Coverage 54.51% → 63.81% lines, 48.92% → 60.89% branches; `vitest.config.ts` thresholds raised 54/53/48/54 → 63/64/60/63.

- `LeafletMap.test.tsx` mocks the `leaflet` module directly (`L.map()`, `map.on`/`off`, `getContainer`) rather than a wrapper hook — the one component in this tree actually driving Leaflet's own API, as opposed to reacting to state around it. Found along the way, not fixed: its `onClick`/`cursorStyle` effects depend on `[onClick]`/`[cursorStyle]` identity, not on whether `mapRef.current` is populated yet, so on first mount — with a stable callback — neither wires up. `WorldMap.tsx`'s real usage happens to work around this: `handleMapClick`'s `useCallback` is keyed on `isSelectingPOILocation`, so toggling location-selection is what changes the callback identity and triggers the effect to (re)run, by which point the map has initialized. The test documents this rather than treating it as a bug to fix under a coverage item.
- `MapContextMenu.test.tsx` — pure props component, no hooks: open/closed rendering, all three menu actions (add marker, measure, add-to-POI) firing with the clicked coordinates and closing, clipboard copy with the "Copied!" feedback state, outside-click-to-close (with the real 0ms `setTimeout` the component uses to avoid closing itself from the same contextmenu event) versus inside-click no-op.
- `MapMeasurementPanel.test.tsx` — mocks `useMeasurement`; mode-tab toggling (start vs. clear on a re-click), point count and distance/area display with the component's own m/km and m²/ha/km² formatting thresholds, Undo/Done disabled-state rules per mode, and that the panel's own `lastMeasurement` state (not the mocked hook) is what keeps the result visible once `mode` resets to idle on finish.
- `MapControls.test.tsx` — mocks `useMapControls`/`useGeolocation`; button-to-hook wiring, disabled zoom/reset with no map, and the `fullscreenchange` listener flipping the Enter/Exit fullscreen label and icon.
- `MapPOIPanel.test.tsx` — the largest (889 lines): list rendering and category filtering, Export/Clear disabled with no POIs, confirmed Clear All, add/edit/delete/fly-to, title and coordinate validation on save, the linked-entity type→id cascading select with `fetchLinkableEntities` mocked, and import-file wiring. Desktop panel branch only (`window.innerWidth` pinned above the mobile breakpoint) — the mobile `Drawer` branch is unexercised, matching the "one representative shape, not every branch" approach TD-45 used.

**Tier 2 outcome (2026-08-04).** Before writing anything, checked who actually imports the eight remaining components: `MapMain.tsx` wires together `MapSearchBar` → `MapUser`, `MapTopBar`, `MapTileSwitcher`, `LeafletGeoJSON`, `LeafletTileLayer`, `MapDetailsPanel` — and `MapMain.tsx` itself has zero importers outside its own directory (`grep` confirmed only a barrel re-export in `index.ts`). `MapThemeSwitcher` is orphaned even from `MapMain`. Per `CLAUDE.md`'s "vendored library stays as inventory, ask before deleting" rule, asked the user for a cable-or-delete decision rather than assuming either way; the answer was **test as-is, leave dead** — write coverage for each component in isolation, without wiring `MapMain` into `WorldMap.tsx`. Eight new test files, 52 new tests, suite 755 → 807. Coverage 63.81% → 70.09% lines, 60.89% → 69.66% branches; `vitest.config.ts` thresholds raised 63/64/60/63 → 70/71/69/69. **This crosses Phase 2's 70% coverage exit criterion** — see `docs/ROADMAP.md`.

- `MapTopBar.test.tsx`, `MapThemeSwitcher.test.tsx` — small pure-props/single-hook components: pill rendering and click wiring; mounted/unmounted placeholder, icon/label per theme, toggle wiring (mocks `useTheme`).
- `MapUser.test.tsx` — the one Radix `DropdownMenu` in this tree with a test. jsdom has no `user-event` dependency in this repo, but a plain `fireEvent.pointerDown` + `fireEvent.click` on the trigger opens it reliably; from there, item clicks (GitHub link, Close Maps → `router.push("/")`, the mobile theme toggle) are ordinary `fireEvent.click`.
- `MapTileSwitcher.test.tsx` — selected-provider label, fallback to the first layer for an unknown id, `onProviderChange` wiring. The label text appears twice (main button + slide-out panel), so assertions scope with `within()` on the main button's role rather than a bare `getByText`.
- `LeafletGeoJSON.test.tsx`, `LeafletTileLayer.test.tsx` — mock `@/app/modules/maps/hooks/useLeafletMap` directly (a fake map object) plus the `leaflet` module's `geoJSON`/`tileLayer` factories, following `LeafletMap.test.tsx`'s pattern of stubbing Leaflet itself rather than a wrapper. Cover: no-op with no map yet, add-and-fly-to-bounds / add-with-defaults, style/prop overrides, invalid-bounds and invalid-url guards, layer replacement on prop change, and cleanup on unmount.
- `MapDetailsPanel.test.tsx` — desktop panel branch only (jsdom's default `window.innerWidth` already reads as desktop), matching `MapPOIPanel.test.tsx`'s convention. Covers the `fetch` to `restcountries.com` keyed on `ISO_A2` (missing code → no fetch), the rendered facts (population/area/capital/currency/languages), a rejected fetch logging rather than throwing, and the close button.
- `MapSearchBar.test.tsx` — the largest of the eight (14 tests): immediate fetch on focus, the 150ms debounce on typing (`vi.useFakeTimers` + `advanceTimersByTimeAsync`), loading/no-results/fetch-failure states, click and keyboard (arrow/Enter/Escape) selection, the selected-country and POI-panel display modes, locate-me and Map Tools wiring, and outside-click collapse. The dropdown panel is CSS-collapsed (`max-h-0`/`opacity-0`) rather than unmounted when closed, so "is it closed" assertions check the panel's class list, not the absence of result text — an early version of these tests asserted text removal and failed for exactly this reason.

**`WorldMap.tsx` cleanup (2026-08-04, TD-46).** The file carried an `eslint-disable @typescript-eslint/no-unused-vars` covering its whole body, justified by `CLAUDE.md`'s "unused is not dead" note. Re-examined: most of what it covered was genuinely dead, not unwired-and-waiting — `MapSearchBar`/`MapTopBar` were commented out of the JSX entirely (no path to ever render), and everything that existed only to feed them (`selectedCountry` state, `handleCountrySelect`, `handleClearSelection`, `handleOpenPOIPanel`, `handleCategoryClick`, `handleMeasurementOpen`, `GEOJSON_STYLE`, the whole `useMapTileProvider()` call and `tileLayerProps`, and the `<MapDetailsPanel>` render — confirmed dead by removing the disable comment and letting `eslint` name every unused local) was removed along with them. The disable comment is gone; the file now imports and renders only what it uses. `CLAUDE.md`'s decision-log entry was narrowed to match — see there for what's still legitimately unwired-scaffolding versus what wasn't.

**Audit (2026-08-04).** What e2e exercised before the strategy pivot, against the Tier 1/2 component list above:

- `map.spec.ts` — map mount/artwork, world switching, and the right-click context menu opening with its three items visible.
- `map-poi-link.spec.ts` (pre-existing, previously missing from `docs/TESTING.md` §"E2E — Playwright") — the "Add to My Places" → linked-entity flow end to end, including the popup's "View NPC" link.

Sub-slices closed or attempted, in order:

1. ✅ **POI panel CRUD (e2e)** — add an unlinked POI → list → edit → delete → gone (`e2e/map-poi-crud.spec.ts`). Real flow coverage; doesn't move the Vitest number.
2. ❌ **Map search/filtering (e2e) — abandoned.** `MapSearchBar`'s only entry point (the search bar itself) was commented out of `WorldMap.tsx` — unreachable by a real user, so there was nothing for e2e to exercise. Now Tier 2: wire-then-test, or delete, as a deliberate feature decision.
3. ✅ **Measurement (e2e)** — distance mode from the context menu's "Measure" item (`e2e/map-measurement.spec.ts`). Real flow coverage; doesn't move the Vitest number.
4. Tile/theme switching — `MapTileSwitcher`/`MapThemeSwitcher` confirmed to have no importer in `WorldMap.tsx` (same status as the now-removed `useMapTileProvider` call). Given a Vitest suite in Tier 2 instead of e2e, since there's no reachable user flow to drive.
5. ✅ **Tier 1 Vitest suites (2026-08-04)** — `MapPOIPanel`, `MapContextMenu`, `MapMeasurementPanel`, `MapControls`, `LeafletMap`. See outcome above.
6. ✅ **Tier 2 Vitest suites (2026-08-04)** — `MapSearchBar`, `MapTopBar`, `MapTileSwitcher`, `MapThemeSwitcher`, `MapUser`, `LeafletGeoJSON`, `LeafletTileLayer`, `MapDetailsPanel`. See outcome above.

**Done.** Both tiers have Vitest coverage; Tier 2 was tested in place rather than wired-or-deleted, per the user's explicit call against `CLAUDE.md`'s "vendored library stays as inventory" rule. `docs/TESTING.md` §2 now reflects the actual result — Vitest, not e2e, is what closed most of this. The suite crosses Phase 2's 70% coverage exit criterion; no further TD is filed for this component tree unless a future session decides to wire or delete the dead `MapMain` subtree, which would be a product decision, not a coverage one.

---

## TD-58 ✅ Dependabot grouped a major ESLint bump into the dev-dependencies group, breaking CI — DONE (2026-08-06)

**Where:** `.github/dependabot.yml`.

**Why:** TD-57 (2026-08-04) added Dependabot with an `ignore` list blocking major-version bumps for `next`/`react`/`@prisma/*`/`typescript` — packages `CLAUDE.md` rule 7 says need a human changelog read — and an `exclude-patterns` list keeping `typescript` out of the grouped `dev-dependencies` PR for the same reason. `eslint` wasn't on either list. Dependabot PR #81 (2026-08-06) grouped a major ESLint bump (9.39.2 → 10.8.0) together with 12 unrelated patch/minor updates under `chore(deps-dev): bump the dev-dependencies group`, and CI's `pnpm lint` step failed: `TypeError: Error while loading rule 'react/display-name': contextOrFilename.getFilename is not a function`. ESLint 10 changed `context.getFilename()` (the _rule_-context method, not `Linter#getFilename` — the two are separate APIs in ESLint's docs) in a way `eslint-plugin-react@7.37.5` — pulled in transitively by `eslint-config-next` — still calls the old way. Not a bug in this codebase; an upstream incompatibility that a same-day major-version PR surfaced.

**Fix:** added `eslint` to `dependabot.yml`'s `dev-dependencies` group `exclude-patterns` (so a future major bump can't hide inside an otherwise-safe grouped PR) and to the `ignore` list with `update-types: ["version-update:semver-major"]` (so Dependabot won't propose one until a human reads the changelog and confirms `eslint-plugin-react`/`eslint-config-next` compatibility) — same treatment as `next`/`react`/`@prisma/*`/`typescript`.

**Not done here:** PR #81 itself. It bundles the breaking major bump with 12 safe updates; resolving it (closing and letting Dependabot re-open a clean set, or manually splitting it) is a GitHub action left to the maintainer rather than done from this session.

**A gap worth naming, not fixed here:** TD-56 and TD-57 (2026-08-04 — `.env.example` and this same `dependabot.yml`) were never given entries in this register despite shipping and merging; a PR merge-commit message claimed "record TD-47 – TD-57" but no `TECH_DEBT.md` entry for any of TD-47–TD-57 exists except this one. Backfilling those is out of scope for this fix — it touches unrelated history — but it means the register currently understates what's actually been done, the same "two documents disagreeing" failure the 2026-07-30 maintenance note below already warns about.

---

## TD-59 ✅ `prisma` CLI and `@prisma/client`/`@prisma/adapter-pg` could bump independently, breaking the build — DONE (2026-08-06)

**Where:** `.github/dependabot.yml`, `package.json`, `pnpm-lock.yaml`.

**Why:** Prisma requires the CLI/generator (`prisma`, a devDependency) and the client runtime it targets (`@prisma/client`, `@prisma/adapter-pg`, both prod dependencies) to be on the same version — a mismatch produces code the runtime can't satisfy, not a warning. TD-57's `dependabot.yml` grouped dependencies by `dependency-type` (`dev-dependencies` vs `prod-dependencies`), which put `prisma` and `@prisma/client`/`@prisma/adapter-pg` in two different groups with no relationship between them. Surfaced 2026-08-06 as two simultaneously open PRs, each breaking CI alone: **PR #83** bumped `@prisma/client` alone (7.1.0 → 7.9.1) — Turbopack's build failed with `Module not found: Can't resolve '@prisma/client/runtime/query_compiler_bg.postgresql.mjs'`, because the still-7.1.0 generator emits an import for a runtime filename the 7.9.1 client no longer ships (only `query_compiler_fast_bg.*`/`query_compiler_small_bg.*` variants exist there now). **PR #87** (the grouped dev-dependencies PR) bumped `prisma` to 7.9.1 without touching the client packages — the mirror-image half of the same mismatch, left latent because that PR's own failure was TD-58's ESLint issue, found first.

**Fix:**

- `dependabot.yml`: added a `prisma` group matching `prisma` and `@prisma/*` with no `dependency-type` restriction, so both sides bump together in one atomic PR regardless of prod/dev classification. Added `exclude-patterns: [prisma]` to `dev-dependencies` so the CLI doesn't also get swept into that group (it would otherwise match both). `prod-dependencies` already excluded `@prisma/*`, kept as-is.
- Added `prisma` (the bare CLI, previously not covered — only `@prisma/*` was) to the major-version `ignore` list, matching `CLAUDE.md` rule 7.
- Aligned the repo to the already-in-flight version to unblock both stuck PRs: `prisma`, `@prisma/client`, `@prisma/adapter-pg` all pinned to `7.9.1` (previously `@prisma/adapter-pg` was already at `^7.9.1` while `@prisma/client`/`prisma` sat at `^7.1.0` — a pre-existing mismatch in the repo before either PR, just not yet triggered). `pnpm prisma generate`, `pnpm build`, `pnpm typecheck`, `pnpm lint` and the full suite (807 tests) all verified green locally before pushing.

**Not done here:** closing PR #83 and #87 themselves — once this merges, both are superseded (the versions they proposed are already in `main`) and can be closed without merging, a GitHub action left to the maintainer.

---

## TD-61 ✅ Option-backed `Int` fields accept any number; an out-of-list value renders as a blank cell — DONE (2026-08-07)

**Outcome:** audited every option-backed column against the live database first (per the plan below) — `SELECT DISTINCT`-equivalent checks via a throwaway script against all 18 columns (`npc.alignment`/`alignmentDomain`/`location`/`faction`, `magicitems.rarity`/`type`, `spells.level`/`circle`/`classes`, and `deities`' 9 option-backed columns) found zero out-of-list values, so a strict membership validator could be applied directly with no data-repair step. Added `optionValueValidator`/`optionArrayValidator` in `app/lib/utils/validators/`, each building a Zod schema from an option list's `value`s; applied to all ~20 fields across `npcMeta`, `deityMeta`, `magicItemMeta`, `SpellsMeta`, replacing every `z.number().int()` and (on `deityMeta`) the weaker `z.coerce.number()`. `pageMetaInvariants.testkit.ts` (TD-40) gained a generic invariant — any field declaring `options` on an integer or array `fieldType` must reject a value not in that list — so it now runs automatically for every domain's test file, including a new `magicItemMeta.test.ts` (the only domain that didn't already have one). Unit tests cover both validator functions directly; `pnpm test`, `pnpm typecheck`, `pnpm lint` and `pnpm format:check` all pass (two pre-existing, unrelated `UPLOAD_DIR`-env failures in `prisma.test.ts` reproduce on `main` too).

**Where:** every field in `app/lib/config/**` that declares an `options` list — roughly 20 across `npcMeta`, `deityMeta`, `magicItemMeta` and `SpellsMeta`.

**Why:** these fields store an `Int` whose meaning comes entirely from a `value:` literal in a hand-maintained TypeScript array (`factions.ts`, `locationList.ts`, `rarity.ts`, …). Nothing checks that a submitted number is actually in the list:

- Nine fields declare `validator: z.number().int()`, which accepts `999`.
- The nine option-backed fields in `deityMeta` declare `validator: z.coerce.number()` — weaker still, accepting the string `"999"` and the non-integer `5.7`.
- Postgres has no constraint either: the columns are plain `Int`.

The failure is silent, not loud. `getDataLabel` filters the option list for a matching `value` and returns `""` when nothing matches, so a row holding an unmatched number displays an **empty cell** — in the list, the card and the form — with no error anywhere. Editing one of the option arrays (renumbering, or deleting an entry) therefore repoints or blanks every row that held an affected number, with nothing to catch it. `factions.ts` already runs `0…8, 10…19, 21, 22` — values 9 and 20 were removed at some point, and whether any row still holds them is unknown.

**Plan:** one shared helper in `app/lib/utils/validators/` that builds a Zod schema from an option list (plus an array variant for `spells.circle` / `spells.classes`), applied to every option-backed field so a new one cannot be declared without membership checking. `pageMetaInvariants.testkit.ts` (TD-40) is the natural place to assert that every field declaring `options` also validates against them, so the rule is enforced for future fields rather than just fixed for today's.

**Audit first.** Run a `SELECT DISTINCT` per option-backed column against the live database before applying the validators. If existing rows hold out-of-list values, a membership validator turns every future save of those rows into a validation failure — on a field the DM may not even be editing. That case needs a decision (repair the data, or reject only newly-submitted out-of-list values), not just the validator.

**Why it is its own item, not part of SPEC-003.** It needs no migration, no schema change and no new table; it covers all ~20 fields rather than the two that become relations; and it is where most of the correctness benefit of the whole "real relations" idea actually lives. Agreed on 2026-08-06 to ship ahead of any schema work. See [`docs/specs/003-real-relations.md`](./specs/003-real-relations.md) §1 for the full analysis.

**Done when:** every field declaring `options` rejects a value outside that list with a field-level error, there is a test proving it per domain (scalar and array), and the invariant suite fails if a future field declares `options` without a matching validator.

---

## TD-62 ✅ POI category names are hardcoded English and reach the UI — DONE (2026-08-07)

**Outcome:** SPEC-004 (already largely implemented by the time this was picked up) kept the 14 POI categories as-is under `kind: "poi"`, confirming the re-theming it flagged as a reason to wait hadn't landed — so this could proceed independently, per its own "Sequencing" note. `POICategoryConfig.name: string` became `labelKey: string`, resolved at the render boundary in `MapPOIPanel.tsx` with `useTranslations()` (ADR-0007's pattern) rather than `resolveOptions`/`SelectOption`, since the category shape carries `color`/`bgColor`/`icon` fields that don't fit that generic type. Added `geography.poiCategories.*` — 14 keys — to both `messages/en.json` and `messages/it.json` (English keeps the original strings; Italian is new authoring, no rulebook to check against per ADR-0007's note on the setting's own lists). `MapPOIPanel.test.tsx`'s one assertion touching a category label was updated to match `vitest.setup.ts`'s global `next-intl` mock (identity function, returns the raw key). Verified live in the browser: switching the locale selector changes all 14 category labels in the "Add Place" panel's Category dropdown. Scope stayed strictly to `POI_CATEGORIES`' `name`/`labelKey` field — the rest of `MapPOIPanel.tsx` (and the map module generally) has plenty of other hardcoded English copy (`"My Places"`, `"Category"`, `"Linked entity"`, the context menu's `"Copy Coordinates"` / `"Add to My Places"`, …), a much larger pre-existing TD-21 gap this item was never scoped to close.

**Where:** `app/modules/maps/constants/poi-categories.ts` — the `name` field of all 14 `POI_CATEGORIES` entries (`"Food & Drink"`, `"Shopping"`, `"Transport"`, …). Rendered at [`MapPOIPanel.tsx:330`](../app/modules/maps/components/map/MapPOIPanel.tsx).

**Why:** TD-21 extracted every user-facing string into `messages/{it,en}.json` and the app ships bilingual, but this list was missed — it declares its labels inline, in English, and the panel renders them directly. An Italian user filtering POIs by category sees English labels. `CLAUDE.md`'s rule is explicit: no new hardcoded UI strings, and these are old ones that survived the sweep.

Found on 2026-08-06 while drafting [SPEC-004](./specs/004-world-model.md), which turns `category` into the world model's `kind` and re-themes these values for the setting (an inn, a temple, a boat in the harbour) — so the strings are going to be rewritten anyway.

**Plan:** replace `name: "Food & Drink"` with a `labelKey`, resolved at the render boundary per [ADR-0007](./adr/0007-message-key-resolution-boundary.md), the way every option list in `app/lib/config/**` already does. Add the 14 keys to both catalogues so TD-21's CI key-set check stays green.

**Sequencing:** cheap and self-contained, so it can ship now. But if SPEC-004 is built soon it will rewrite this list wholesale, and doing both means translating strings twice — worth checking which is closer before starting.

**Done when:** no `POI_CATEGORIES` entry carries a hardcoded display string, and switching locale changes the category labels in `MapPOIPanel`.

---

## TD-64 ✅ `WorldMap.tsx`'s async-effect map-loading pattern trips `react-hooks/set-state-in-effect` — **DONE (2026-08-07)**

**Where:** [`app/ui/geography/WorldMap.tsx`](../app/ui/geography/WorldMap.tsx) — the `useEffect` that used to call `void initializeMap()`.

**Why:** PR #90 (Dependabot, dev-dependencies group) bumped `eslint-config-next` 16.0.10 → 16.2.12, which pulled in the React Compiler's `react-hooks/set-state-in-effect` and `react-hooks/refs` rules. Three pre-existing patterns started failing `pnpm lint` as a result — unrelated to what that PR actually changed (only `package.json`/lockfile). Two were fixed outright on 2026-08-06: `MapSearchBar.tsx`'s `selectedIndex` reset moved from a `useEffect` to the "adjust state during render" pattern from the React docs, and `usePOIManager.ts`'s `tRef.current = t` moved from the render body into a dependency-less `useEffect`. PR #90 itself went 49 commits stale before it could land and was superseded by PR #112, which carried the same dependency bump plus a third pre-existing fix in this family (`useNavigableChildren.ts`'s ref mutated during render) and pinned `eslint-plugin-react-hooks` to `7.1.1` via `pnpm.overrides` — without that override, `pnpm install` resolved 7.0.1, which does not flag this rule family at all.

`WorldMap.tsx`'s case was different from the other two: the old `initializeMap` was `async`, and the rule flagged the function invoked directly in the effect body because it transitively called `setState` through an `await` — a known category of false positive for this rule with async local functions declared, then called, in an effect. Re-verified against `eslint-plugin-react-hooks@7.1.1` on 2026-08-07: still flagged, so the false-positive read held and no upstream fix had landed.

**Fix:** restructured the effect per the plan below — the dynamic `import("leaflet")` is the only genuinely async step, so it now stays a plain `.then()`/`.catch()` chain instead of an `async` function called from the effect body. Building the overlay and calling `setCurrentImage` moved into the `.then()` callback, which the rule can see is synchronous. A `cancelled` flag guards against committing state after an unmount or a `map`/`mapUrl` change mid-flight (the old `async` version had no such guard). No behavior change; `WorldMap.test.tsx`'s 11 cases pass unmodified.

**Done when:** the disable comment is removed and `pnpm lint` still passes. ✅ — no `eslint-disable-next-line react-hooks/set-state-in-effect` remains in this file.

---

## TD-65 ✅ `DATABASE_URL` in this dev environment isn't a throwaway DB — e2e debris landed in real data — **DONE (2026-08-07)**

**Where:** `.env`'s `DATABASE_URL`, which `pnpm test:e2e` also writes and deletes real rows against (`CLAUDE.md`'s own warning on the command).

**Why:** found 2026-08-06 while starting SPEC-004 T3 — the `poi` table's only 5 rows were e2e test debris (`"E2E World 1786045869959"`, four `"E2E POI …"` rows linked to `npc` ids 713–716), not a DM-created root. No real world had been created via the M4 UI yet; the debris was masquerading as one, with an arbitrary uploaded test image instead of the real `piani-esistenza.jpg`. Deleted by hand before T3's seed ran (confirmed no live-data references first: nothing had `parentId` pointing at the fake root, `npc` 713–716 weren't otherwise touched).

This means whatever ran `pnpm test:e2e` most recently was pointed at this same dev database rather than a disposable one, contrary to `CLAUDE.md`'s explicit instruction. It is easy to do by accident — nothing enforced `DATABASE_URL` being different for `pnpm dev` vs `pnpm test:e2e`, both read the same `.env`. On investigation, the more precise mechanism is Playwright's own `reuseExistingServer: true` default outside CI: a `pnpm dev` already running against `.env`'s real database is exactly what gets silently attached to, rather than a fresh e2e-configured server.

**Fix:** both parts of the plan below, not just one. `playwright.config.ts` now loads `.env.test` (new — see `.env.test.example`) and passes its `DATABASE_URL` explicitly to the dev server it spawns for `webServer`, never `.env`'s; it throws at config-load time if `.env.test` is missing, has no `DATABASE_URL`, or that value matches `.env`'s. Separately, `reuseExistingServer` is now unconditionally `false` (previously `!process.env.CI`, i.e. `true` locally) — the actual root cause found above — so a stray dev server on `:3000` now fails the run on a port conflict instead of being silently reused. Both checks are skipped in CI (`process.env.CI`), which has no `.env`/`.env.test` at all — the `e2e` job already provisions its own disposable Postgres service and sets `DATABASE_URL` as a job-level env var (`.github/workflows/ci.yml`), so requiring a file there would just break CI for no protection gained. `docs/TESTING.md` §E2E and `CLAUDE.md`'s command warning updated to describe the new setup and point at `.env.test.example`'s exact commands for creating the second database inside the same Postgres container.

**Done when:** running `pnpm test:e2e` locally cannot write to the same database `pnpm dev` uses, either because the config makes it structurally impossible or because a guard refuses to start otherwise. ✅ — verified directly: `pnpm exec playwright test --list` throws before listing anything when `.env.test` is absent, and again when its `DATABASE_URL` is set equal to `.env`'s; succeeds once it names a distinct database.

---

## TD-66 ✅ `UPLOAD_DIR`'s relative default silently splits map-image files from the DB rows referencing them — **DONE (2026-08-07)**

**Where:** [`app/lib/config/env.ts`](../app/lib/config/env.ts)'s `UPLOAD_DIR` (default `./storage/maps`, per `.env.example`), consumed by [`FilesystemMapImageStore`](../app/lib/storage/FilesystemMapImageStore.ts).

**Why:** `UPLOAD_DIR` is a relative path, resolved against whatever `process.cwd()` happens to be for the process that wrote it — not tied to the repo root or to any other process reading it. `DATABASE_URL` has no such ambiguity (it names a server, not a location on disk), so nothing about running two checkouts of the same repo against one shared Postgres instance warns that map images need the same care.

Hit 2026-08-07: SPEC-004 T3's migration script (`app/seed/migrateWorldTreeT3.ts`) ran from an agent worktree, uploading four map images via `defaultMapImageStore.put()`. The DB rows it created (in the one shared dev database) correctly reference those images' ids — but the actual JPEG bytes landed in the worktree's own `./storage/maps/`, not the maintainer's separate checkout of the same repo. `/dashboard/geography` loaded with no errors (`fetchRootPlace` succeeded — the DB row was fine) but every map image 404'd, because that checkout's `./storage/maps/` was empty. Fixed by hand: copying the four files across.

**Fix:** `env.ts` now rejects a relative `UPLOAD_DIR` outright — `path.isAbsolute()`, refined at parse time, throwing a message that names TD-66 — instead of silently resolving it against whichever checkout happens to be running. When `UPLOAD_DIR` is unset entirely, it now defaults to a fixed, checkout-independent path under `os.homedir()` (`~/.campaign-settings/storage/maps`) rather than throwing as it did before; every checkout on the same machine agrees on this path regardless of `process.cwd()`. `.env.example` documents the requirement and leaves the variable commented out (recommending the default) rather than shipping the relative value that caused the incident; `docs/adr/0008-map-image-storage.md` updated to match. **Side effect worth noting:** making `UPLOAD_DIR` optional-with-a-default also fixed 3 previously-failing, pre-existing test cases in `app/lib/connections/prisma.test.ts` that had nothing to do with TD-66 directly — they failed only because `UPLOAD_DIR` wasn't set in their test environment, which the new default now supplies. `app/lib/storage/FilesystemMapImageStore.test.ts` still fails standalone on a missing `DATABASE_URL`, unrelated to this fix.

**Done when:** running the app (or a migration script) from a second checkout of this repo, pointed at the same `DATABASE_URL`, serves every existing map image with no manual file copy. ✅ — both checkouts now resolve `UPLOAD_DIR` to the same absolute, home-anchored path by default; a checkout that still has an old relative value in its own `.env` fails loudly at startup instead of silently writing to the wrong directory.

---

## TD-67 ✅ "Add to My Places" context-menu label is misleading — it creates any kind, not just a POI — **DONE (2026-08-07)**

**Where:** [`MapContextMenu.tsx`](../app/modules/maps/components/map/MapContextMenu.tsx)'s `label="Add to My Places"` / `sublabel="Save this location"` menu item — the only entry point into `MapPOIPanel`'s "Add Place" form.

**Why:** found 2026-08-07 verifying SPEC-004 T2/T3's UI end-to-end. Since M5, that one context-menu item opens a form whose first field is a `Kind` selector covering all seven kinds (`region`, `plane`, `city`, `dungeon`, `deity`, `npc`, `poi`) — not just a POI. The label and sublabel both predate M5 and were never updated once the form grew beyond POIs, so a DM reading "Add to My Places / Save this location" has no reason to expect a plane or an NPC pin lives behind it.

**Fix:** exactly the rename the plan proposed — `label="Add Place"` / `sublabel="Create a place here"`, matching `MapPOIPanel`'s own "Add Place" heading. `MapContextMenu.tsx` still hardcodes its copy directly in JSX (TD-21, bilingual UI, has not reached this file), so this stays a plain string change, not a catalogue key. Updated every reference to the old copy: `MapContextMenu.test.tsx`'s assertions and test names, and the `getByRole` selectors in `e2e/map-poi-crud.spec.ts` and `e2e/map-poi-link.spec.ts`.

**Done when:** the context-menu item's label and sublabel describe what the form actually does for every kind, not just POI. ✅ — verified via `MapContextMenu.test.tsx` (8/8 passing, including the "shows/hides depending on `onAddPOI`" and "calls `onAddPOI`" cases against the new text). The two e2e specs' `getByRole` selectors were updated to match but not re-run end-to-end in this session — no `.env.test` was set up locally and the change is a same-length string swap already covered by the unit-level render assertions; CI's `e2e` job will be the first real run against the new copy.

---

## TD-68 ✅ `MapPOIPanel`'s Close button is unclickable — a same-`z-index` overlay intercepts the click — **DONE (2026-08-07)**

**Where:** [`MapPOIPanel.tsx`](../app/modules/maps/components/map/MapPOIPanel.tsx) — the desktop side-panel's close button (`absolute top-4 right-4 z-10`, `aria-label="Close"`) versus the hero-image gradient overlay (`absolute inset-0 bg-gradient-to-t ... z-10`) in the same stacking context.

**Why:** found and reproduced live 2026-08-07. Both elements share `z-10`; per CSS stacking rules a tie resolves by DOM order, and the gradient overlay comes after the button, so it wins and sits on top everywhere the two overlap — including exactly where the close button is. `document.elementFromPoint()` at the button's own center returns the gradient `div`, not the button, confirming every click there is swallowed before it reaches `onClick`. Once open, a DM has no way to close this panel from the button that says "Close" — only navigating away or (on mobile, a separate `Drawer` implementation) swiping down still works.

**Fix:** exactly the one-line fix the plan proposed — the close button's `z-10` raised to `z-20`, matching the title overlay's existing `z-20` and clearing the gradient's `z-10`. Audited the rest of the header per the plan's own risk note: the Add/Import/Export/Clear action buttons live in a normal-flow (non-`absolute`) row below the hero image entirely, never overlapping it — no other element in this panel shared the collision.

**Verification:** added `e2e/map.spec.ts`'s "clicking the visible Close button closes the desktop POI panel" — a real Playwright `.click()`, which performs actionability/hit-target interception before dispatching, exactly the check `document.elementFromPoint()` did manually during triage. Confirmed both directions locally: reverted to `z-10` and re-ran just this test, which failed with Playwright's own diagnostic naming the exact intercepting element — `<div class="... bg-gradient-to-t ... z-10">... subtree intercepts pointer events` — then restored `z-20` and re-ran, passing (5/5 in the full file). `MapPOIPanel.test.tsx`'s existing `fireEvent.click` case (27/27 passing) was insufficient on its own, as the plan predicted: it calls the handler directly and would not have caught this.

**Done when:** clicking the visible "Close" (X) button closes the desktop panel every time, verified by a test that simulates a click at the button's actual rendered position (not just calling the handler directly, which would not have caught this). ✅

---

## TD-69 ✅ `poi.linkedType`/`linkedId` has no unique constraint — a second pin per NPC/deity is silently possible — **DONE (2026-08-07)**

**Where:** [`prisma/schema.prisma`](../prisma/schema.prisma)'s `poi` model — currently `@@index([linkedType, linkedId])`, a plain index.

**Why:** SPEC-004 §6 documents this pair as `@@unique([linkedType, linkedId])` and relies on that guarantee explicitly: "it makes a second pin for the same NPC impossible rather than merely discouraged." The unique constraint was never actually added when M2 built the column — only a lookup index. Found 2026-08-07 by reproducing it directly: creating a `deity` place through `MapPOIPanel` for Elune (already pinned by SPEC-004 T4's migration, `linkedId` 18) succeeded without any error, leaving two `deity` pins for the same record. Deleted by hand after confirming nothing referenced the duplicate.

This is a real data-integrity gap, not just a spec/implementation mismatch on paper: nothing in the app — form validation, the server action, or the database — stops it from recurring for any NPC or deity, silently, indefinitely.

**Fix:** ran the audit query first (`SELECT "linkedType", "linkedId", count(*) FROM poi WHERE "linkedType" IS NOT NULL GROUP BY 1,2 HAVING count(*) > 1` against the live dev DB) — 0 rows, nothing for the constraint to reject. Replaced the plain `@@index` with `@@unique([linkedType, linkedId])` in `schema.prisma` (Postgres's normal unique-index semantics exempt `NULL`, so every unlinked `poi` row is unaffected). TD-63 is still open, so this went through its documented hand-apply workaround rather than `prisma migrate dev`: wrote `prisma/migrations/20260807130000_poi_linked_unique_constraint/migration.sql` by hand, applied it directly against the live dev DB via `docker exec … psql`, then `prisma migrate resolve --applied`. `prisma migrate diff` against the live DB afterward reported only one remaining difference — an empty, pre-existing `customers` table unrelated to this schema and to TD-69 — confirming nothing else leaked into this migration.

**Verification:** added `e2e/map-poi-link.spec.ts`'s "a second POI linked to the same NPC is rejected, not silently duplicated", run against a real Postgres with the migration applied. The server log confirms the actual mechanism: a genuine `PrismaClientKnownRequestError` (`P2002`, `Unique constraint failed on the fields: (linkedType, linkedId)`) is thrown by the real database, caught by `usePOIManager.addPOI`'s existing rollback-and-toast path (previously only unit-tested against a generic mocked rejection, never against this real error), and surfaced to the DM as "Impossibile salvare «…». La modifica è stata annullata." — the second pin is never created. Chose a real end-to-end test over a mocked unit test deliberately: a mock proves the application's error-handling code path works, not that the database itself enforces the constraint, which is the actual claim TD-69 needed proven.

**Done when:** the constraint exists in `schema.prisma` and the live DB, and a test proves a second `create` for the same `(linkedType, linkedId)` pair is rejected. ✅

---

## TD-70 ✅ No rendering path exists for `deity`/`npc` pins on the map, even once positioned — **DONE (2026-08-07)**

**Where:** `app/modules/maps/hooks/` — `usePOIManager.ts` only renders `kind: "poi"` markers (filters `row.kind === "poi"`); `useNavigableChildren.ts` only renders navigable kinds (`region`/`plane`/`city`/`dungeon`) that carry a map. Nothing renders `deity` or `npc` pins.

**Why:** found 2026-08-07 giving Elune (a deity) real coordinates through `MapPOIPanel`'s "Add Place" flow — the row was created successfully (until TD-69's duplicate got cleaned up) with `lat`/`lng` set, but nothing appeared on the map. There is currently no hook, marker layer, or icon set for `deity`/`npc` kinds at all — not a bug in an existing path, an entirely missing one.

This sits next to, but is narrower than, SPEC-004 T4's already-deferred "derive and display location from the tree" (reading a record's place by walking up its pin — see `docs/specs/004-world-model.md` T4). That deferred item is about _computing_ a location to show in the NPC/deity UI; this item is about the map itself never drawing a `deity`/`npc` pin as a marker at all — a DM can give one coordinates (TD-71 aside, once they exist to give), but can never see it on the map to confirm the placement looks right.

**Fix:** exactly the plan's shape — `app/modules/maps/hooks/useLinkedEntityMarkers.ts`, mirroring `useNavigableChildren.ts`'s data-fetch/draw-effect structure (same `fetchPlaceChildren` call, same `refetchToken` wiring), but filtering for `kind === "deity" || kind === "npc"` with non-null coordinates and a resolved link, and rendering its own circular marker (colour and emoji per `LinkableEntityType` — purple ✨ for `deity`, teal 🧑 for `npc`) with a popup linking to the entity's own page, reusing `usePOIManager.createMarker`'s popup-link pattern. Wired into `WorldMap.tsx` alongside `useNavigableChildren`, sharing the same `parentId`/`placesRefetchToken`. New code, so unlike the POI popup it's modeled on, the title is HTML-escaped before reaching the popup — no reason to start a fresh file with an XSS gap an existing one happens to have.

**Verification, and a real Playwright/Leaflet interaction bug found along the way:** `e2e/map-linked-entity-markers.spec.ts` creates a deity, places it via "Add Place", and clicks the resulting marker. A real Playwright `.click()` (move-then-mousedown-then-mouseup) reliably failed to open the bound popup — reproduced directly: the marker received focus and Leaflet's own outline-suppression ran, proving the click landed on the right element, but no `.leaflet-popup` ever appeared, while a plain synthetic `element.click()` run by hand in a live browser session opened it every time. Root cause: Leaflet's own map-drag handler reads Playwright's synthetic mouse movement into position as the start of a pan and suppresses the click it would otherwise forward to the marker — not a bug in this hook or the app, and the reason `map-poi-link.spec.ts`'s existing popup test never actually clicks a marker either, using `flyToPOI`'s `openPopup()` call instead. Worked around here with `locator.dispatchEvent("click")`, which fires the DOM event Leaflet listens for without going through synthetic-mouse-event drag detection.

**Done when:** a `deity` or `npc` pin with coordinates renders as a clickable marker on its parent's map. ✅ — 7 new unit tests (`useLinkedEntityMarkers.test.ts`, incl. an HTML-escaping case) plus the e2e test above, run against a real Postgres.

---

## TD-71 ✅ No way to position or edit a place that already exists — only newly-created ones get coordinates — **DONE (2026-08-07)**

**Outcome:** both interactions the 2026-08-07 product decision called for, per [SPEC-005](./specs/005-place-repositioning.md) — a "Da posizionare"/"Unplaced places" section in `MapPOIPanel`'s list view (click-to-place through the existing crosshair mode) and drag-to-reposition on every marker all three hooks render. `updatePoi` needed no changes at all — no `kind` filter, no `kind` field in its update schema, so it was already reusable for any kind; every write in both flows sends only `{ id, lat, lng }`, never `category` (SPEC-005 §6's one hazard).

Landed as nine commits on `td71-place-repositioning`, in SPEC-005 §10's order:

- **T0 (TD-72, done first — see its own entry):** inline `style` → Tailwind in the two marker hooks' HTML, sequenced ahead because T4/T5 rewrite the same lines.
- **T1:** `useUnplacedChildren.ts` — data-only hook reading a place's children still missing `lat`/`lng`, any kind.
- **T2:** the panel section itself (presentational), plus a `positioningPlaceId` prop so a row shows "Click on map (cancel)" while its own positioning is in flight.
- **T3:** wiring into `WorldMap.tsx` — the crosshair mode is shared with the create flow, branching on whether a place is being positioned; `usePOIManager` exports `reloadPOIs` (its existing internal `loadPOIs`) since a newly-positioned `poi` isn't in its own optimistic-update state yet.
- **T4–T6:** drag-to-reposition in `usePOIManager.ts`, `useNavigableChildren.ts` and `useLinkedEntityMarkers.ts`. `useNavigableChildren.ts` needed an explicit guard (`justDragged`, a plain per-marker closure variable) so a drop doesn't also trigger `onDescend` — Leaflet's own click suppression after a drag isn't a documented cross-version/touch guarantee.
- **T7:** e2e coverage for the drag flow (`e2e/map-place-repositioning.spec.ts`) — a real mouse gesture, reload, and a coordinate-changed assertion proving the write persisted. **The picker flow (§5.A) has no e2e spec, deliberately** — there is no in-app path that produces an unplaced place to start from (`placeSchema.ts` requires `lat`/`lng` at creation for every kind; the only unplaced rows that have ever existed are SPEC-004's one-time seed script's), and reaching around that with raw-DB seeding in the e2e harness would be a new precedent bigger than this item. Covered instead at the unit/integration level: `useUnplacedChildren.test.ts`, `MapPOIPanel.test.tsx`'s unplaced-places block, `WorldMap.test.tsx`'s positioning block.

**A real bug found by a test, not by inspection, mid-implementation:** `useNavigableChildren.ts`'s first draft read `previous` off the closure inside `setChildren`'s own updater function — React does not guarantee that updater runs before the next line of caller code executes, so `previous` was `undefined` by the time `revert()` needed it on a failed drag. Fixed the same way `usePOIManager` already does it: a `childrenRef` kept in sync via its own effect, read synchronously instead of trusting the updater's timing. Applied correctly from the start in `useLinkedEntityMarkers.ts` (T6).

**Also found doing T7's local e2e setup, not fixed here:** filed as TD-73 — `.env.test.example`'s documented `prisma db push` step leaves a fresh e2e database unable to seed, because the `faction` table's data only comes from a migration's raw SQL, which `db push` never runs.

The original write-up follows for context.

---

### TD-71 (original) 🟠 No way to position or edit a place that already exists — only newly-created ones get coordinates

**Where:** `MapPOIPanel.tsx`'s `handleEditMode` (only reachable from `POIListItem`'s `onEdit`, itself only ever fed `kind: "poi"` rows by `usePOIManager`) — the only path in the app that can set or change a place's `lat`/`lng` after creation.

**Why:** found 2026-08-07 while verifying SPEC-004 T3/T4's seeded tree (166 places and pins, all with `null` coordinates by design — "assigned a parent, not yet placed", per §6). There is no UI to give any of them a position: the only way a `region`/`plane`/`city`/`dungeon`/`deity`/`npc` place gets `lat`/`lng` is choosing that kind in "Add Place" _at creation time_, right-clicking the exact spot on the map. Nothing lets a DM select an existing place from the tree and say "place it here" — the closest workaround is deleting and recreating it, which loses everything that made it what it was (a `deity`/`npc`'s `linkedId`, a `region`'s own children underneath it).

This is not a bug introduced by T3/T4 — the gap predates them (M5 was only ever designed around create-time positioning) — but T3/T4 are what expose it: they are the first thing to populate the tree with places nothing can ever position through the UI as it stands today.

**Done when:** a DM can select any existing place (any kind, not just `poi`) and give it a position on its parent's map, without deleting and recreating it.

---

## TD-73 ✅ `.env.test.example`'s documented e2e setup (`prisma db push`) leaves a fresh DB unable to seed — **DONE (2026-08-07)**

**Outcome:** `.env.test.example` and `docs/TESTING.md` §E2E's step 2 now say `prisma migrate deploy`, with an inline note on why `db push` fails (it skips `add_faction_table_and_fk`'s raw-SQL `INSERT`). `grep -l "INSERT INTO" prisma/migrations/*/migration.sql` returns only that one migration, so no other data-seeding migration has the same gap — nothing else to fix. Verified against the local e2e database left over from TD-71's session (already migrated with `migrate deploy`, not recreated — a `DROP DATABASE`/`CREATE DATABASE` reset was attempted for a from-scratch check but blocked by the permission classifier as destructive): `faction` holds 21 rows, `npc` 2, no FK violation, and `pnpm test:e2e e2e/npc-crud.spec.ts --project=chromium` passes (3/3).

**Where:** `.env.test.example`, `docs/TESTING.md` §E2E's setup instructions.

**Why:** found 2026-08-07 provisioning a fresh e2e database for TD-71's T7. Both places instruct `DATABASE_URL="<.env.test's URL>" pnpm prisma db push` to sync the schema before `pnpm db:seed`. Following that exactly reproduces: `magicitems`/`deities` seed fine, then `npc` fails with `Foreign key constraint violated on the constraint: npc_fazione_fkey`. The `faction` table (SPEC-004 T1) is populated by a raw-SQL `INSERT` inside migration `20260806220000_add_faction_table_and_fk`, not by `prismaSeed.ts` — `db push` diffs the schema shape only, it never runs migration files, so the table exists but stays empty. `prisma migrate deploy` (which does run migration SQL) fixes it; confirmed working against the same fresh database.

**Plan:** change `.env.test.example`'s comment and `docs/TESTING.md` §E2E to say `prisma migrate deploy`, not `prisma db push`. Worth checking whether any other data-seeding migration has the same problem before calling this done — `add_faction_table_and_fk` might not be the only one.

**Done when:** following `.env.test.example`'s own instructions on a brand-new database, verbatim, ends with a working `pnpm db:seed` and a passing `pnpm test:e2e`.

---

## TD-63 ✅ Local dev DB's migration history had a gap `migrate dev`/`migrate deploy` couldn't get past — **DONE (2026-08-08)**

**Outcome:** resolved all three untracked/failed migration rows against the maintainer's dev DB, and found and fixed one more drift the original write-up hadn't caught.

- Confirmed with `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script` that the live DB matched the two pending migrations' target schema except for one leftover: the `customers` table (Next.js Learn tutorial debris, 0 rows, no code references — TD-06's dead-tutorial-table cleanup had already gotten `invoices`/`revenue` but missed this one). Dropped it with the maintainer's explicit confirmation, per CLAUDE.md's rule against unconfirmed `DROP`s, then the diff went empty.
- `prisma migrate resolve --applied` for `20260726093000_add_spells_nome_drop_tutorial_tables` and `20260726100000_add_timestamps_and_name_indexes`, and for the `20251126152855_resetio` row, which had reverted to **failed** since the write-up's last check — exactly the SPEC-004 M2 leftover it had already flagged as "worth checking before the next migration attempt." `applied_steps_count: 0` confirmed it died on its very first statement (an "already exists" against objects `db push` had already created), and the DB-wide diff being empty confirmed its target state was already live, so `--applied` was correct there too.
- `prisma migrate status` then reported no pending, no failed — but a real `prisma migrate dev` round-trip (throwaway nullable column on `spells`, reverted after) still hit drift: `ALTER TABLE "png" RENAME TO "npc"` (`20260730020000_rename_png_table_to_npc`) renames the table but not Postgres's auto-named objects, so a full sequential replay leaves the primary key `png_pkey` and the name index `png_nome_idx`, while the maintainer's DB — rebuilt with `db push` at some point since — already had `npc_pkey`/`npc_nome_idx`. Added a corrective migration, `20260808150000_rename_npc_pkey_and_index`, doing the two renames explicitly (same pattern as `20260726093000`'s corrective fix), then `resolve --applied` on the dev DB since it was already in the target state.
- Re-ran the throwaway-column round-trip against the fixed history: `prisma migrate dev` applied cleanly, no shadow-DB drift, no reset prompt.

**Where:** `my-database-container` (the maintainer's local dev Postgres, `DATABASE_URL` in `.env`). `_prisma_migrations` there, plus the new `prisma/migrations/20260808150000_rename_npc_pkey_and_index/`.

**Why:** the dev database was originally built with `db push`, and only some migrations were ever recorded as applied against it — `20260730020000_rename_png_table_to_npc` and `20260731120000_add_poi_table` (both hand-applied via `docker exec … psql` then marked with `prisma migrate resolve --applied`, per that migration's own header comment). The three migrations before them (`20251126152855_resetio`, `20260726093000_add_spells_nome_drop_tutorial_tables`, `20260726100000_add_timestamps_and_name_indexes`) were never recorded, even though the schema they describe was already live — the DB's actual shape and its tracked history disagreed.

This blocked both commands that assume a clean history:

- `prisma migrate dev` builds a shadow database and replays every migration file from empty; the replay died partway through with `relation "png" does not exist` (a step assumed state the shadow DB never had, because the real DB got there by a different path).
- `prisma migrate deploy` tried to apply the DB's actual pending list in order and died the same way, now with `relation "deities" already exists` — the SQL was trying to create a table the live DB already had.

Surfaced again on 2026-08-06 while shipping SPEC-004 M2's migration, which had to be applied the same workaround way as M1: hand-write the SQL (via `prisma migrate diff --from-config-datasource --to-schema` against the live DB, which needs no shadow database), apply it directly with `docker exec … psql`, then `prisma migrate resolve --applied` to record it.

---

## TD-75 ✅ `pnpm test` fails on a clean checkout — one suite needs a `DATABASE_URL` that only CI provides — **DONE (2026-08-08)**

**Outcome:** `vitest.config.ts`'s `test` block now sets `env: { DATABASE_URL: "postgresql://admin:postgres@localhost:5432/placeholder" }`, the same placeholder `.github/workflows/ci.yml` already sets for the `test` job. Verified with `env -u DATABASE_URL pnpm test`: 139/139 files, 1029/1029 tests, green with no `.env` file present and nothing exported. `pnpm typecheck`, `pnpm lint` and `pnpm format:check` all pass on the same change.

**Where:** `app/lib/config/env.ts` (the eager validation), surfaced by `app/lib/storage/FilesystemMapImageStore.test.ts`. The harness gap was in `vitest.config.ts`, which set no `env`.

**Why:** `env.ts` parses the environment **at import time** — deliberately, per TD-02b, and the file says why: _"a missing variable throws immediately, naming it, at the first import instead of at first use."_ That is right for the app. It also means any test that exercises real code importing `env.ts` needs a `DATABASE_URL` present, and nothing in the test harness provided one.

So `pnpm test` on a machine that had not exported it failed **one file out of 139** with a `ZodError` naming `DATABASE_URL`, while everything else passed. Reproduced 2026-08-08; `set -a; . ./.env; set +a; pnpm test` was green, so the failure was environmental, not a real regression.

**Two things made this worth an item rather than a note.**

- **It was invisible in CI**, which is why it survived. `.github/workflows/ci.yml` sets `DATABASE_URL: postgresql://admin:postgres@localhost:5432/placeholder` as a job env var for the `test` job, so the suite was green there and nothing signalled the gap.
- **It made the project's own Definition of Done unreliable.** `CLAUDE.md` requires "`pnpm test` passes" before a change is complete. On a fresh clone that command was red for reasons unrelated to the change, so the first thing anyone did was diagnose a non-bug — the exact cost `CLAUDE.local.md` exists to prevent.

**Plan (as executed):** gave `vitest.config.ts` an `env` block setting a placeholder `DATABASE_URL`, mirroring exactly what CI already does. Self-contained, no dependency on a gitignored local file, and it fixes the class rather than the instance.

Three alternatives, and why not:

- **Load `.env` in `vitest.setup.ts`** — makes the suite depend on a gitignored file, so a fresh clone still fails. This is the obvious-looking fix and it does not work.
- **Mock `env.ts` in the affected suite** — narrow, and recurs for every future test of code that reads env.
- **Make `env.ts` validate lazily.** This would fix it, and it **reverses a deliberate TD-02b decision** quoted above. Do not trade the app's fail-fast behaviour for a test-harness convenience; fix the harness.

---

## TD-74 ✅ `pageMetaFields` spread four domain metas into one flat object — a name collision silently discarded one — **DONE (2026-08-08)**

**Outcome:** `pageMetaFields.ts` now declares a `SharedMetaField` union (`"alignment" | "alignmentDomain" | "location"`) and a type-level check, `DomainMetaFieldsAreDisjoint`, asserting that every pair of the four domain metas is disjoint outside that set. A real collision fails `pnpm typecheck`, naming the offending pair.

Two things surfaced only by testing the guard against an induced collision, not obvious from the plan:

- **A naive `keyof A & keyof B` never catches anything**, because domain metas key their entries by enum member and string enums are nominal — `DeityMetaField.alignment` and `NpcMetaField.alignment` are different types despite both being `"alignment"` (the same fact `MetaConfigKey`'s own comment already documents, for the same reason). `keyof typeof deitiesMeta & keyof typeof npcMeta` intersects to `never` even when the two really do share a key, silently defeating the whole check. Verified in isolation before writing it into the real file: an `E1.alignment`/`E2.alignment` pair (same string, different enum) produces no error with a bare `keyof` intersection and does with `` `${keyof A}` & `${keyof B}` `` — the template literal `MetaConfigKey` already uses to collapse enum members to their string values.
- **A union of the six pairwise checks doesn't survive lint.** Today every pair is genuinely disjoint, so `CollidingKeys<...> | CollidingKeys<...> | ...` is six indistinguishable `never`s — exactly what `@typescript-eslint/no-duplicate-type-constituents` and `no-redundant-type-constituents` exist to catch, and they did, correctly, since this isn't the union it looks like. Restructured as a mapped object type (`DomainMetaPairs`, one named property per pair) checked against `Record<keyof DomainMetaPairs, never>` instead — no `|` syntax for the linter to flag, and a real collision now names its pair in the error (e.g. `magicItemsNpc`) rather than just surfacing as an anonymous string literal.

**Verified by probe, not by an automated test** — this project has no type-testing harness (no `.test-d.ts` convention, no `expectTypeOf`/`tsd` anywhere), and the "Done when" below is itself phrased as a manual `pnpm typecheck` check. Added a throwaway colliding key to `npcMeta.ts` (`rarity`, already declared in `magicItemsMeta`) and confirmed `pnpm typecheck` failed naming `magicItemsNpc`; added a throwaway `DeityMetaField.location` entry to `deityMeta.ts` and confirmed the allowed-shared-field case stayed clean; reverted both. `pnpm typecheck`, `pnpm lint` and `pnpm format:check` all pass on the real change.

**Where:** `app/lib/config/pageMetaFields.ts`.

**Why:** the registry is built as `{ ...deitiesMeta, ...spellsMeta, ...magicItemsMeta, ...npcMeta }`. Domain metas key their entries by enum member, and those members are plain strings — `DeityMetaField.alignment` and `NpcMetaField.alignment` are both `"alignment"`. **Last spread wins, so `npcMeta`'s declaration is the one that survives, and `deityMeta`'s is discarded with no type error.** Object spread does not report duplicate keys, and `satisfies Record<string, PageMeta>` only checks the shape of what survives.

This was correct purely by accident of the colliding fields being identical: `alignment`, `alignmentDomain` and `location` genuinely are the same field for both domains, which is why `deityMeta.ts` declares none of them and `pagesConfig.ts`/`listConfig.ts` reach for `NpcMetaField.*` on the deity pages. `pagesConfig.ts`'s own header comment documents the arrangement, so the sharing is deliberate.

**What made it debt rather than a design** is that nothing distinguished deliberate sharing from an accidental collision. If someone added a `deities.title` while `npcMeta` already declared `title` — plausible, both domains have one, and they mean different things — the deity form and list would have silently rendered the NPC field's label, placeholder, options and validator. No compiler error, no test failure unless one happened to assert that exact label. SPEC-003 §1 spotted this and recorded it as "worth recording for a future reader, though not this spec's business"; it was true and unguarded from then until this fix.

The risk was rising with [SPEC-006](./specs/006-factions.md): once a field can declare `optionTable`, a collision would silently swap not just a label but _where a field's options come from_ — this guard is now in place before SPEC-006 T6 switches `npcMeta.faction` to a table source.

---

## TD-72 🟢 `usePOIManager.ts` and `useNavigableChildren.ts` build marker/popup HTML with inline `style`, not Tailwind classes

**Where:** `app/modules/maps/hooks/usePOIManager.ts`'s `createMarker` (POI markers and their popups) and `useNavigableChildren.ts`'s marker `html` — both build Leaflet `L.divIcon`/`bindPopup` content as raw HTML template strings using `style="..."` attributes.

**Why:** found 2026-08-07 when the maintainer reviewed PR #119 (TD-70) and pointed out `useLinkedEntityMarkers.ts` — new in that PR — did the same thing, and flagged it as a rule that was true all along but never written down: this project uses Tailwind exclusively, no inline styles, including in non-JSX raw HTML strings (CLAUDE.md's "Non-negotiable rules" §8 now says so explicitly). `useLinkedEntityMarkers.ts` was fixed before merge. These two older files were the precedent it copied the _pattern_ from (not the specific violation — inline styles predate TD-70 entirely) and are now the only two places in `app/modules/maps/**` still doing it.

**Plan:** convert both to the same `class="..."` Tailwind-utility approach `useLinkedEntityMarkers.ts` now uses — straightforward 1:1 translation (`width: 32px` → `w-8`, `border-radius: 50%` → `rounded-full`, arbitrary values for anything off the default scale), no behavior change. Small enough to be one commit touching both files.

**Done when:** no `style="..."` attribute remains in any marker or popup HTML string under `app/modules/maps/**`.

---

## TD-76 ✅ `renderRichText` injects stored text as raw HTML with no sanitisation — **DONE (2026-08-13)**

**Outcome:** the fix was neither of the two options the item originally weighed. Checking the actual call sites first (`ControlType.Textarea` on every field this touches, no sanitiser library anywhere in `package.json`, no WYSIWYG control in the app) showed the DM has never authored real HTML — every description is plain text typed into a `<textarea>`. So `dangerouslySetInnerHTML` was not "unsanitised rich text," it was **plain text being misrendered as HTML that happened not to have broken yet.** That reframes the fix: not "sanitise the HTML" (implies HTML is legitimately authored) and not "switch to Markdown" (Phase 5's separate, bigger feature, with its own spec, later) — the correct minimal fix is to stop treating the string as HTML. `renderRichText` now renders `{datum}` as JSX text (React escapes it — an `<img onerror=...>` typed into a field renders as literal characters, never as a real element) inside a `whitespace-pre-wrap` div, which preserves the DM's line breaks without injecting `<br>` markup. Zero new dependencies, no input-control change, and it does not foreclose Phase 5 Markdown — that will replace this function's body entirely when it is built, unblocked either way. Three new tests replace the one that asserted the old (defective) behaviour: HTML-looking text renders literally rather than as markup, a script/event-handler payload never executes, line breaks survive via CSS rather than `<br>` injection. Verified in a real browser against seeded spell descriptions — multi-line text renders correctly, no visual regression.

**(original) Where:** `app/lib/utils/data/renderRichText.tsx` was four lines:

```tsx
const renderRichText = (datum: string): ReactNode => (
  <div dangerouslySetInnerHTML={{ __html: datum }} />
);
```

It is the `getDatum` of every `description` field, so **every description in the
database is rendered as unsanitised HTML** on the card and list pages.

**(original) Why this is Medium and not Critical.** The app is self-hosted, single-user, and
the only author of that text is the DM writing about their own world. There is no
untrusted submitter today, and non-negotiable rule #2 (validate at the boundary)
is satisfied for _shape_ — `z.string()` accepts the text, which is correct; it is
the _rendering_ that trusts it.

**(original) Why it is not Low either.** Two of the boundaries are already wider than "the DM
types it":

- **`pnpm db:import`** loads a JSON file from disk through the same Zod
  validators. A library exported from somewhere else, or edited by hand, reaches
  `renderRichText` unchanged.
- **The player-facing read-only view** (`ROADMAP.md` Phase 5) is the point at
  which a second reader exists, and it is the wrong moment to discover this.

**(original) The fix is small** — sanitise on the way out, or keep the field plain text and
render Markdown instead. That second option is not a workaround: `ROADMAP.md`
Phase 5 already lists "Rich text in descriptions — `renderRichText` exists as a
stub; make it real", and the DM named formatted descriptions as one of the three
things they miss most (2026-08-10). **So this item and that feature are the same
piece of work, and doing them together is cheaper than doing either alone.**
Decide the direction when it is scheduled; do not sanitise HTML now and then
replace it with Markdown next month.

**Why the original framing's two options were both wrong, and a third existed.** The item asked to decide between sanitising HTML and switching to Markdown — both assume the field legitimately carries markup today. Neither is true. The actual defect was narrower and cheaper than either option it was framed against, which is why "decide the direction when scheduled" turned out to be the wrong question: there was no direction to decide, only a bug to fix. Phase 5's Markdown feature remains exactly as open as it was — this item closing does not touch it.

---

## TD-77 ✅ An entity's location is resolved through two unreconciled read paths — **DONE (2026-08-13)**

**Outcome:** read both functions and every call site before picking a direction, per the item's own instruction not to guess. `fetchEntityLocationSummaries` (`EntityList`) and `fetchDerivedAncestry` → `toDerivedPlacements` (`EntityLibrary`) turned out not to be a coin flip: `toDerivedPlacements`'s `DerivedPlacement` (`place`, `plane`, `zoneId`, `poiId`) is already a strict superset of what `LocationSummary` (`zoneId`, `poiId`, `title`) gave `EntityList` — same precedence (the POI's title over the Zone's, `null` when nothing is assigned), same ids, plus a `plane` field the admin list simply has no column for and ignores. Pointing `EntityList` at the same path `EntityLibrary` already used was therefore the cheaper direction with no adapter needed, exactly the "pick whichever already has the shape the other call site needs" instruction the item gave.

One asymmetry surfaced only by reading, not guessable from the two functions' names alone: `fetchEntityLocationSummaries.ts` opened with `"use server"`, making it an independently POST-reachable Server Action, which is why it called `requireSession()` — per `requireSession`'s own docstring, "Server Actions are POST endpoints any client can reach, and the proxy does not cover them." `fetchDerivedAncestry.ts` carries no such directive; it is a plain server-only function only reachable from other server code during render (the dashboard's own auth gate, `auth.config.ts`'s `authorized` callback, already covers the page it renders inside), the same pattern `fetchFilteredNpc`/`fetchFilteredDeities` already use for both the admin list and the public library. Losing the `requireSession()` call is therefore not an auth regression — it brings `EntityList`'s location read in line with every other read it already makes, not an exception to non-negotiable rule #1.

Changed `app/ui/components/EntityList.tsx` to call `fetchDerivedAncestry` + `toDerivedPlacements` instead, reading `place`/`zoneId`/`poiId` off the resulting `Record<number, DerivedPlacement>` in place of the old `Map<number, LocationSummary>`. Deleted `fetchEntityLocationSummaries.ts`, `fetchEntityLocationSummaries.test.ts`, and the now-unused `LocationSummary` interface. No coverage was lost in the deletion: the precedence and null-fallback tests were re-derived as `EntityList.test.tsx` assertions against the real (unmocked) `toDerivedPlacements`, the same pattern `EntityLibrary.test.tsx` already used to keep its own suite honest about the real reduction logic; the deities-vs-npc dispatch and DB-error-wrapping cases were already independently covered in `fetchDerivedAncestry.test.ts`. The one test with no equivalent — "rejects an unauthenticated request" — was dropped deliberately, not folded in: it was asserting the now-removed `requireSession()` call, which the paragraph above explains was never actually protecting anything the page's own auth gate didn't already cover.

Updated the two doc comments (`pageMetaFields.ts`'s `location` field, `deriveEntityAncestry.ts`'s module docstring) and `fetchDerivedAncestry.ts`'s own docstring to describe the single path, rather than leaving them to reference a function that no longer exists.

**(original) Where:** `EntityList` resolved an NPC/deity's location via `fetchEntityLocationSummaries`. `EntityLibrary` resolved the same thing via `fetchDerivedAncestry` → `toDerivedPlacements`. Both were correct, and agreed, but only because both independently relied on the same `zoneId := poi.zoneId` invariant — nothing in the code enforced that they stayed in step if that invariant ever changed.

**(original) Why this shape.** This was exactly the failure shape [SPEC-007](./specs/007-placement-backlog.md) §7 named in advance ("two things doing one job and drifting", after TD-09's quartets and the metadata layer's near-forks) and asked to reconcile in its implementation plan. What shipped instead (T3, PR #142) was the minimum that unblocked the card's "Sconosciuta" state — `toDerivedPlacements` also carried `zoneId`/`poiId` — without collapsing the two paths into one.

**(original) The fix is a direction choice, not a mechanical one:** either point `EntityList` at `toDerivedPlacements` too, or have `EntityLibrary` read `fetchEntityLocationSummaries` instead. Pick whichever already has the shape the other call site needs, then delete the loser.

---

## TD-80 ✅ Deity, magic-item, and faction create/update Server Actions lack unit and e2e test coverage — **DONE (2026-08-17)**

**Outcome:** followed the two templates the item pointed at, one per mutation shape. Unit tests (`createDeity.test.ts`, `updateDeity.test.ts`, `createMagicItem.test.ts`, `updateMagicItem.test.ts`, `createFaction.test.ts`, `updateFaction.test.ts`) follow `createNpc.test.ts`/`updateNpc.test.ts` — the closest existing pattern, since all six share the same `requireSession()` + `buildCreateSchema`/`buildUpdateSchema` shape npc's mutations use, unlike the maps mutations' `toDatabaseError`-wrapped try/catch. None of the six wraps its Prisma call in a try/catch, so unlike `createNpc`/`updateNpc` there is no foreign-key or `DatabaseError`-wrapping case to assert — each suite covers only what the code actually does: unauthenticated rejection (no write), a successful create/update with the exact `data` payload asserted, a non-positive id rejected on update without a write, and one out-of-range-value rejection per domain (an `optionValueValidator` field — `deityType`/`rarity` — for deities and magic items; a missing `name` for factions, whose only two fields are unconstrained `z.string()`s with no option list to violate). Valid test payloads pull real option values via `firstOptionValue` from each domain's own option-list files rather than hardcoding numbers, the same source the production defaults use. 20 new unit tests, all passing; `pnpm typecheck` caught two payloads using bare strings for `Deity.holidays`/`Deity.meaning`, which are string enums (`Holidays`, `TarotMeaning`) — fixed by importing the actual enum members instead of loosening the interface.

e2e specs (`deities-crud.spec.ts`, `magicitems-crud.spec.ts`, `factions-crud.spec.ts`) follow `spells-crud.spec.ts`/`npc-crud.spec.ts`: create → find via `?query=` → edit → delete, filling only the Nome field and leaving every select at its form default, the same scope `npc-crud.spec.ts` uses for the domain with the next-most fields. One thing worth recording since it isn't obvious from `queryFields.ts` alone: that file excludes `name` from magic items' per-field filter list ("No `nome` or `descrizione` here… that is how both magic item queries already were"), but the free-text `?query=` search in `getQuery.ts` always matches on `name` regardless of domain — it is a separate code path from the per-field filters `queryFields.ts` governs — so the same `gotoX(page, name)` helper works unchanged across all four CRUD specs. Verified against a real Postgres e2e database (`my_database_e2e`, already provisioned from an earlier session but missing its `.env.test` — recreated from `.env.test.example` and brought current with `prisma migrate deploy`, which applied three pending SPEC-006/009/010 migrations). All 5 tests pass (`auth.setup`, `world.setup`, the three new specs).

Deities' pre-existing `deities-list.spec.ts` is unchanged and untouched — it still covers list rendering against seeded rows; the new `deities-crud.spec.ts` is the create/update/delete flow that was genuinely missing.

**(original) Where:** Six Server Actions had no test coverage at all — `createDeity.ts`/`updateDeity.ts`, `createMagicItem.ts`/`updateMagicItem.ts`, `createFaction.ts`/`updateFaction.ts`. All six had `requireSession()` guards and Zod validation via `PageMeta` in place — the audit confirmed no auth or correctness bugs, purely a coverage gap. Spells and NPC had e2e CRUD coverage (`spells-crud.spec.ts`, `npc-crud.spec.ts`) and all maps mutations had unit coverage (`app/lib/data/maps/*.test.ts`); deities' e2e was list-only, and magic items/factions had no e2e CRUD spec at all.

**(original) The fix:** unit tests following the maps mutation-test pattern (mock Prisma, auth, and cache revalidation; assert the write payload's shape); e2e CRUD specs following `spells-crud.spec.ts`/`npc-crud.spec.ts`, covering create, update, and delete.

---

## Recommended execution order

```
1. ✅ TD-06  delete dead code            → removed ~half of TD-04's errors first
2. ✅ TD-04  fix remaining type errors
3. ✅ TD-03  migrate to Vitest, get a green suite
4. ✅ TD-05  ESLint + Prettier + CI      → locks in 1–3 permanently
5. ✅ TD-01  auth guards (+ tests)       → done; requireApiSession + requireSession
6. ✅ TD-02  Zod validation (+ tests)   → buildEntitySchema + parseIdParam
7. ✅ TD-07  pin versions, one lockfile
8. ✅ TD-24  Playwright + 40 E2E specs    → needed TD-23 to make the CI job blocking
9. ✅ TD-17  portfolio README
--- Phase 1 complete: the project is correct, safe and verified ---
10. ✅ TD-08  type the metadata layer
11. ◑ TD-20a strict flags, cheap batch + ES2022 target (exactOptionalPropertyTypes done)
12. ✅ TD-19  rename identifiers to English → residual set became TD-33
14. ✅ TD-11 schema timestamps + indexes (relations remain, Phase 3)
14b. ✅ TD-27 SpellLibrary's mount effect deleted
14c. ✅ TD-28 seed ids removed; the database assigns them
15. ✅ TD-12  single where-clause
17. ✅ TD-13  typed errors                  → preserve { cause }; biggest diagnosability win
18. ✅ TD-25  startup DB-reachability check → done with TD-13, as advised
19. ✅ TD-10  real notifications            → also closed TD-13's last step
20. ✅ TD-09  collapse duplicated components
21. ✅ TD-22  lint backlog to zero          → 293 → 0; every rule back to error
23. ✅ TD-15  accessibility pass            → zero axe violations, not an allowlist
23b. ✅ TD-31 hydration mismatch            → shared mutable PageMeta.options
23c. ✅ TD-26 / TD-29 / TD-30 / TD-32       → see the summary table
24.  ✅ TD-33  the Italian identifiers TD-19 missed → compiler-verified, no behaviour change
25.  ✅ TD-21  extract UI strings, ship it + en    → L; message-key resolution + locale switcher + CI key-set check
26.  ✅ TD-35  e2e specs resolve copy from the catalogue, not literals
27.  ✅ TD-02b remaining trust boundaries (env, localStorage, GeoJSON, Prisma results) → Phase 2 complete
28.  ✅ TD-20b noUncheckedIndexedAccess → 20 sites in the vendored maps module fixed with documented assertions
29.  ✅ TD-14  map POIs into Postgres → Phase 3, closed 2026-08-01
30.  ✅ TD-36  proxy.ts matcher let .jpg through the auth/i18n gate
✅ TD-18 was done early (it unblocked the build)
--- everything above is done. What is actually left: coverage, TD-37–TD-43 ---
31.  TD-37  authenticate() + connections/** → 0% on the one untested auth surface
32.  TD-38  data-layer fetch/count for deities, magicitems, npc → 51% to the 90% target
33.  TD-39  app/lib/utils/** pure functions → 51% to the 95% target, cheapest per hour
34.  TD-40  app/lib/config/** metadata → npcMeta 14%, deityMeta 25%, target 80%
35.  TD-41  app/lib/hooks/** → useFilterController untested, target 70%
36.  TD-42  app/ui/** behaviour → EntityForm/List/Library first, target 60%
37.  TD-43  app/modules/maps/** geometry + hooks → target 50%, rendering stays E2E-only
--- TD-37–43 all closed 2026-08-02; per-tier targets met, but coverage.all: false hides the true gap ---
38.  TD-44  coverage.all: true, re-measure, re-scope the 70% gap into new dated items
```

**Maintenance note (2026-07-30).** This block had drifted badly: it carried ✅ on 9
items when 21 were done, which made it read as "Phase 2 has barely started" while
the summary table at the top of this file — which is accurate, and is the one to
trust — showed the opposite. Two documents disagreeing about what is finished is
worse than either being merely out of date, because the reader cannot tell which
to believe. If you close an item, tick it in **both** places or delete this block.

The ordering is not arbitrary: each step makes the next one cheaper or safer. In particular, do not attempt TD-09 before TD-08, do not attempt TD-01/TD-02 before TD-03 (you want a working test suite before you touch security-critical code), and do not attempt TD-24 before TD-01/TD-02 — the E2E specs assert auth and validation flows those two items create.

---

## TD-03 addendum — the Jest → Vitest migration plan, as executed

**Moved here from `docs/TESTING.md` §4 on 2026-08-08.** It was 88 lines of a finished 2026-07-22 migration — including the original install commands and config — sitting in the middle of the document people open to learn how to write a test today. The four recorded deviations are the part worth keeping, and they are kept verbatim below; `TESTING.md` now links here instead.

Kept for the record, and because four steps went differently than written. Deviations, all deliberate:

1. **`vite-tsconfig-paths` was installed and then removed.** Vite resolves tsconfig paths natively now (`resolve: { tsconfigPaths: true }`); Vitest prints a deprecation notice if you use the plugin. One fewer dependency than this plan called for.
2. **Coverage thresholds were set at 14/9/9/13, not 70/70/60/70.** Setting them at the target would have failed CI on day one — the exact failure mode §2 warns about. They ratchet up instead, and are **27/25/19/27 today**; §2 is the current figure, this line is what the migration shipped with.
3. **Playwright was not installed.** TD-03's exit criterion is a green unit suite enforced by CI; the eight specs in §3 are a body of work in their own right, and `pnpm create playwright` is interactive besides. The CI `e2e` job was left documented-as-unrunnable rather than half-done — **TD-24 installed it properly on 2026-07-25**, and the job has been blocking since 2026-07-26.
4. **Tests import from `vitest` explicitly** rather than relying on `globals: true` for typing. Dropping `@types/jest` left `test`/`expect` untyped under `tsc`, and explicit imports fix that without adding a `types` array to tsconfig, which would have overridden the default and pulled the rug on `@types/node`.

Also removed: `__test__/mocks/next/*`, orphaned once Jest's `moduleNameMapper` went away — nothing imported them.

**Original plan below.** Effort was ~2h as estimated.

**1 — Install**

```bash
pnpm remove jest jest-environment-jsdom @types/jest @babel/preset-env @babel/preset-react @babel/preset-typescript
pnpm add -D vitest @vitejs/plugin-react vite-tsconfig-paths jsdom @vitest/coverage-v8
```

**2 — `vitest.config.ts`**

```ts
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [react(), tsconfigPaths()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    include: ["**/*.{test,spec}.{ts,tsx}"],
    exclude: ["**/node_modules/**", "**/e2e/**", "**/.next/**"],
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      exclude: ["**/*.config.*", "**/generated/**", "app/seed/**", "**/*.d.ts"],
      thresholds: { lines: 70, functions: 70, branches: 60, statements: 70 },
    },
  },
});
```

`vite-tsconfig-paths` makes the `@/*` alias work without duplicating the mapping — one fewer thing to keep in sync than Jest's `moduleNameMapper`.

**3 — `vitest.setup.ts`**

Port `jest.setup.ts`, replacing `jest.mock` with `vi.mock`. The `TextEncoder`/`TextDecoder` polyfills are no longer needed — Vitest's jsdom environment provides them.

**4 — Delete**

`jest.config.ts`, `jest.setup.ts`, `babel.config.js`, `__test__/stubs/` (Vite handles CSS and asset imports natively).

**5 — Port existing tests**

Rename `__test__/utils/createEmptyArraytest..ts` → `createEmptyArray.test.ts` (it was never being collected). Keep `generatePwdHash.test.ts`, `parseSerializedArray.test.ts`, `sortByField/index.test.ts`, `Select.test.tsx`. Delete `dashboard-snapshot.tsx`. The `__test__/mocks/next/*` mocks mostly carry over with `jest.fn` → `vi.fn`.

**6 — Playwright**

```bash
pnpm create playwright
```

Config: `testDir: "./e2e"`, `webServer` pointing at `pnpm dev`, `baseURL: "http://localhost:3000"`, `trace: "on-first-retry"`.

**7 — Scripts**

> ⚠️ The `typecheck` script below is the **original plan and is wrong** — do not
> copy it. A bare `tsc --noEmit` passes vacuously in a fresh checkout, because the
> route-handler signatures live in types Next generates. The live script is
> `next typegen && tsc --noEmit`; see TD-04.

```json
{
  "typecheck": "tsc --noEmit",
  "lint": "eslint .",
  "test": "vitest run",
  "test:watch": "vitest",
  "test:coverage": "vitest run --coverage",
  "test:e2e": "playwright test",
  "test:e2e:ui": "playwright test --ui"
}
```

---

---

## TD-44 / TD-45 / TD-46 addendum — the coverage sweep, as executed

**Moved here from `docs/TESTING.md` §1 on 2026-08-08**, where four dated paragraphs of closed-item narrative sat above the material someone opening that file actually needs. The reusable techniques were lifted into `TESTING.md` §1's "Techniques that took a while to work out"; the record of what each item did is below, verbatim.

**TD-46 Tier 1 done (2026-08-04):** `LeafletMap.test.tsx`, `MapContextMenu.test.tsx`, `MapMeasurementPanel.test.tsx`, `MapControls.test.tsx`, `MapPOIPanel.test.tsx` — the five `app/modules/maps/components/map/**` components `WorldMap.tsx` actually renders, previously all at 0%. 46 new tests; suite grew 709 → 755; lines 54.51% → 63.81%. `LeafletMap`'s own suite mocks the `leaflet` module directly (`L.map()`, event wiring) rather than stubbing a wrapper hook, and along the way found that its `onClick`/`cursorStyle` effects key off prop identity, not map readiness — documented in the test file rather than "fixed", since it's how `WorldMap.tsx`'s real usage already works (a `useCallback` whose identity changes on the relevant state change).

**TD-46 Tier 2 done (2026-08-04):** the remaining `app/modules/maps/components/map/**` components — `MapSearchBar`, `MapTopBar`, `MapTileSwitcher`, `MapThemeSwitcher`, `MapUser`, `LeafletGeoJSON`, `LeafletTileLayer`, `MapDetailsPanel` — reachable only through `MapMain.tsx`, which itself has no importer outside its own directory. Asked the user for a cable-or-delete decision per CLAUDE.md's "vendored library stays as inventory" rule; the answer was to test them as-is, in isolation, without wiring `MapMain` into `WorldMap.tsx`. 52 new tests across 8 files; suite grew 755 → 807; lines 63.81% → 70.09%, branches 60.89% → 69.66%. `MapSearchBar.test.tsx` and `MapDetailsPanel.test.tsx` are the two substantial suites (14 and 7 tests): search debounce via `vi.useFakeTimers`/`advanceTimersByTimeAsync`, keyboard navigation, and — since the dropdown panel is CSS-collapsed rather than unmounted (`max-h-0`/`opacity-0`) — assertions check the panel's class list rather than the absence of result text. `MapUser.test.tsx` opens its Radix `DropdownMenu` in jsdom with a plain `fireEvent.pointerDown` + `fireEvent.click` on the trigger, no `user-event` dependency needed. `MapDetailsPanel` is tested on its desktop-panel branch only (jsdom's default `window.innerWidth` already reads as desktop), matching `MapPOIPanel.test.tsx`'s existing convention of not exercising the mobile `Drawer` branch.

**TD-45 done (2026-08-04):** page-level route components (`app/[locale]/dashboard/**`, `app/ui/geography/WorldMap.tsx`) had no coverage target and 0% coverage. 10 new test files cover the repeated shapes once each rather than per domain — `error.tsx`/`not-found.tsx`/`loading.tsx`/`layout.tsx`, the overview page, the public list-page pattern (`spells/page.tsx` stands in for `deities`/`magicitems`/`npc`), the admin list-page pattern (`admin/spells/page.tsx`), the admin "new item" pattern (`admin/spells/new/page.tsx`), `geography/page.tsx`'s map-switcher state, and `WorldMap.tsx`'s own bootstrap effect and POI-selection flow (its child components and hooks are stubbed — each already has its own suite; five components and four hooks after TD-46's cleanup removed two that were dead, not unwired). 27 new tests; suite grew 682 → 709.

**`coverage.all` investigated, found moot (TD-44, 2026-08-02):** the plan was to flip `coverage.all: true` to remove the v8 provider's suspected blind spot — without it, a file no test ever imports doesn't appear in the report at all, so the denominator could in principle be silently undercounting the codebase. Trying it on Vitest 3 first produced byte-identical totals (3289 lines) with the flag on or off; on this repo's Vitest 4.1.10 the option doesn't even compile anymore, because `CoverageOptions` dropped it — "instrument every `include`d file regardless of import" is now unconditional default behaviour, not an opt-in. So there was no blind spot to remove and nothing to set in `vitest.config.ts`. What the full picture _did_ surface, cleanly, is two directories nothing has a target for: page-level route components and `app/modules/maps/components/**` (Leaflet rendering) — filed as TD-45 and TD-46.

---

## Phase 4 — Session tooling

### TD-88 ✅ The sidebar cannot scroll, so the last nav items (logout, locale) are unreachable — **DONE (2026-08-18)**

**Outcome:** one class added to the sidenav's own column, `md:overflow-y-auto`, alongside the layout column's existing `md:overflow-hidden` (left untouched, so the page itself still does not scroll — [PR #183](https://github.com/pastorello/nextjs-campaign-settings/pull/183)).

**The bottom-pinning trap the write-up warned about was checked, not assumed.** Rather than eyeballing it in a browser, the actual pinning mechanism was traced in the markup: a `grow` spacer between the nav links and the locale-switcher/sign-out controls — and its parent column, also `grow` — push the bottom controls down regardless of list length, independent of `overflow`. `sidenav.test.tsx` (new) asserts both elements still carry `grow` and that the spacer is immediately followed by the locale switcher then the sign-out form, so a future change that breaks the pin by _reordering_ rather than by removing a class still fails the test. `layout.test.tsx` was extended to assert the page-level `md:overflow-hidden` survives.

The original description follows.

---

### TD-88 (original) 🟠 The sidebar cannot scroll, so the last nav items (logout, locale) are unreachable

The dashboard sidebar is `flex h-full flex-col py-4 px-2` (`app/ui/dashboard/sidenav.tsx:13`)
inside a layout column that is `h-screen ... md:overflow-hidden`
(`app/[locale]/dashboard/layout.tsx:5`). Nothing in that chain scrolls. While the
nav was short this was invisible; now that the sections have grown past the
viewport, the items at the bottom — **sign-out and the locale switcher** — are
clipped away with no way to reach them.

**The fix, in shape:** let the nav's own column scroll (`md:overflow-y-auto` on
the sidebar container), keeping the layout's `md:overflow-hidden` so the page
itself still does not. Check that the sign-out block stays pinned to the bottom
when the list is short — `mt-auto`/`grow` spacing there is doing that job today
and a naive overflow change can break it.

**Not the same bug as TD-84**, though they rhyme: this one is a missing scroll
container, that one is a wrong height. Fixing either does not fix the other.

---

### TD-89 / TD-90 ✅ Card disclosure chevrons — wrong ancestor, wrong rotation target — **DONE (2026-08-18)**

**Outcome:** both fixed together, as the write-up asked, across every card with the pattern — [PR #184](https://github.com/pastorello/nextjs-campaign-settings/pull/184), two commits (one per root cause). `NpcCard` gained the missing `group` ancestor; all five cards now rotate `flex h-10 w-10 items-center justify-center`-boxed icons rather than a non-square wrapper, with `transition-transform` added so it reads as a turn.

**The check-the-neighbours instruction found a real, unreported bug.** `SpellCard` and `FactionCard` both had the exact TD-90 defect — a bare `w-[40px]` div rotated instead of the icon inside it — even though nothing had been reported about either. Neither had the TD-89 defect (both already carried `group` on their `DisclosureButton`). Fixed identically to `DeityCard`/`MagicItemCard`, so all five cards now share one shape.

**Verification discipline:** each new/extended test was confirmed to fail against the pre-fix source by stashing only the `.tsx` sources while keeping the new tests, then re-running — all five test files failed as expected before the fix, confirming genuine regression coverage rather than tests that happened to pass either way.

The original descriptions follow.

---

### TD-89 (original) 🟢 `NpcCard`'s chevron never rotates — the `group-*` variant has no marked ancestor

`NpcCard`'s disclosure arrow stays pointing down whether the card is open or
closed. The class is there — `group-data-open:rotate-180` (`NpcCard.tsx:97`) —
but it cannot ever match: a `group-*` variant needs an ancestor carrying the
`group` class, and `NpcCard`'s `DisclosureButton` does not have one.
`DeityCard.tsx:47` and `MagicItemCard.tsx:22` both do (`className="... group"`),
which is precisely why their arrows move and this one does not. The class is
also on the button itself here rather than on the icon, where the other two put
it.

**The fix, in shape:** mark the ancestor `group` and move the rotation onto the
chevron, matching the other two cards — then fix all three the same way per
TD-90, since the shape those two use is itself wrong.

### TD-90 (original) 🟢 `DeityCard`/`MagicItemCard` rotate a non-square wrapper, so the chevron shifts instead of turning in place

Both cards wrap the chevron in `<div className="w-[40px] group-data-open:rotate-180">`
(`DeityCard.tsx:113`, `MagicItemCard.tsx:50`) and rotate **the wrapper**. The
wrapper is 40px wide but takes its height from the icon and does not centre it,
so a 180° turn about the box's centre lands the glyph somewhere else — the DM
sees it slide toward the edge rather than pivot.

**The fix, in shape:** rotate the icon, not the box, and give the box a square,
centred geometry (`flex h-10 w-10 items-center justify-center`) so the pivot and
the glyph share a centre. Add `transition-transform` while there, so it reads as
a turn rather than a jump.

**Do TD-89 and TD-90 as one change across all three cards** — same file shape,
same fix, and leaving them inconsistent is how the divergence happened in the
first place. `SpellCard` and `FactionCard` have the same disclosure pattern and
should be checked in the same pass even though nothing has been reported about
them.

---

### TD-91 / TD-92 ✅ Dashboard counts four domains of six, and none of the cards are clickable — **DONE (2026-08-18)**

**Outcome:** [PR #187](https://github.com/pastorello/nextjs-campaign-settings/pull/187), two commits. `fetchCardData` gained `prisma.zone.count()` and `prisma.faction.count()` in the same `Promise.all`; every card now wraps in the locale-aware `Link` from `@/i18n/navigation`, pointing at `/dashboard/magicitems`, `/dashboard/npc`, `/dashboard/spells`, `/dashboard/deities`, `/dashboard/geography` (places — the route predates the card and was never renamed) and `/dashboard/factions`, each verified to have a real `page.tsx` before being wired.

**The DM's decision on TD-91's open question:** count every place in the tree, not only positioned ones — the `zone.count()` call carries no filter.

**A pre-existing test needed a companion fix, not a workaround.** `__test__/data/errorPropagation.test.ts`'s prisma mock builds its count array eagerly; adding two new `count()` calls to `fetchCardData` meant the mock needed `zone`/`faction` stubs too, or the pre-existing DB-unreachable propagation test threw before it ever reached the rejection it was testing for. Stubs added, not the assertion loosened.

The original descriptions follow.

---

### TD-91 (original) 🟡 The dashboard counts four domains of six — places and factions were never added

`fetchCardData` (`app/lib/data/fetchCardData.ts`) counts magic items, NPCs,
spells and deities. Places and factions — both of which now exist as full
domains (SPEC-004, SPEC-006) — are missing, so the dashboard silently
under-reports what the campaign contains. Neither spec added the count when it
shipped.

**The fix, in shape:** two more `prisma.*.count()` calls in the same
`Promise.all`, two more `Card`s in `CardWrapper` (`app/ui/dashboard/cards.tsx`),
and the two message keys in **both** `messages/it.json` and `messages/en.json`
(a key in one and not the other fails CI's key-set check). Check what "places"
should count — every place in the tree, or only positioned ones — before
writing the query; TD-79 is about exactly that ambiguity elsewhere.

### TD-92 (original) 🟢 The dashboard's cards are not clickable, so the counts lead nowhere

`Card` (`app/ui/dashboard/cards.tsx:37`) renders a static tile. Seeing "142
spells" and wanting to go to the spells list is the obvious next move, and there
is nothing to click.

**The fix, in shape:** wrap each card in the locale-aware `Link` from
`@/i18n/navigation` (not `next/link` — the locale segment matters, TD-21) and
point it at that domain's list page. Do this after TD-91, so the two new cards
get their links in the same pass rather than being added and then linked.

---

### TD-81 ✅ Every map is framed with the same square default bounds, so any non-square image is stretched — **DONE (2026-08-19)**

**Outcome:** [PR #189](https://github.com/pastorello/nextjs-campaign-settings/pull/189). The open question was answered by the DM: keep the coordinate space in image pixels, preserve the aspect ratio, letterbox rather than crop, and make sure a full zoom-out is still reachable. The image-loading effect now frames the map with the stored/default bounds at `opacity: 0`, then corrects to the loaded image's real `naturalWidth`/`naturalHeight` via `computeImageBounds` once it reports them, fading in only after the correction lands — so a DM never sees the wrong-aspect-ratio frame, even briefly.

**A second, real bug was found and fixed in the same PR, not left for later:** the async image-load callback fires `map.fitBounds`/`setView`, and Leaflet's `movestart` event fires identically for that and a real user drag — `useMapContextMenu`'s close-on-movestart handler was closing an open right-click menu out from under a DM who had just opened it, whenever the image happened to finish loading mid-interaction. Fixed with a `runWithoutClosing()` wrapper scoped to WorldMap's own programmatic camera moves; a genuine drag still closes the menu. This was traced from a CI E2E failure via the actual Playwright trace artifact, not guessed at — see TD-87's entry below for the full mechanism, since both fixes shipped together.

The original description follows.

---

### TD-81 (original) 🟠 Every map is framed with the same square default bounds, so any non-square image is stretched

**Severity:** 🟠 High · **Effort:** M · **Found:** 2026-08-17, reported by the DM while navigating root → material plane → Kang

Descending from the material plane into Kang's realm renders that map visibly
deformed. Nothing about Kang is special: **no map in the tree is framed to its
own image.** `DEFAULT_MAP_BOUNDS` (`app/modules/maps/lib/utils/placeMapView.ts:22`)
is a hardcoded square, `[[0, 0], [2000, 2000]]`, and
`parsePlaceMapBounds` falls back to it for every place, because nothing ever
writes `mapBounds`: `updateZoneMap` only ever sets `mapImage`, and M4's
create-world flow only sets `title`/`mapImage` — the file's own header comment
says so. `WorldMap.tsx:562` then hands those bounds to `L.imageOverlay`, which
stretches whatever pixels it is given to fill them. An image close to 1:1 looks
fine; a 3:2 or 2:3 one is scaled non-uniformly along one axis.

**The stretch factor is the image's aspect ratio, nothing else** — which is why
the root and the material plane look right and Kang does not, and why the
distortion is stable rather than zoom-dependent.

**The fix, in shape:** derive the bounds from the image's real pixel dimensions
instead of a constant, so the overlay's aspect ratio always matches the file's.
Two places it could happen, and they are not exclusive:

- **At upload (preferred).** Read the image's intrinsic size in the upload
  route handler and persist `[[0, 0], [height, width]]` into `mapBounds`. One
  write, no client work, and `checkPlacement`'s existing use of
  `parsePlaceMapBounds` — which validates that a child's coordinates fall
  inside the parent's map — starts being correct too, instead of validating
  against a square that does not describe the map.
- **At render (fallback for maps already uploaded).** `L.imageOverlay`'s image
  exposes `naturalWidth`/`naturalHeight` on load; bounds could be recomputed
  then. Needed only if we choose not to backfill.

**Open question for the DM before implementing:** should the stored coordinate
space stay in image pixels (so `mapBounds` is literally the file's dimensions
and every existing pin keeps meaning what it meant), or be normalised to a
fixed range? Pixels are the lower-risk answer, but it means **existing pins
placed against the old square bounds will land in the wrong spot once the
bounds change**, and that migration is the reason this is M rather than S.

---

### TD-83 ✅ The "up" button is unreachable once you descend — it scrolls out of view above the map — **DONE (2026-08-19)**

**Outcome:** [PR #189](https://github.com/pastorello/nextjs-campaign-settings/pull/189). "Up" moved out of `GeographyExplorer`'s scrolling header row into the map's own overlay container — the same `relative` box `WorldMap`, `MapControls` and `MapTileSwitcher` already float in — so it can no longer scroll away from the thing it acts on, independent of whatever TD-84 does to the surrounding page chrome. The header keeps the title and the unpositioned count. Regression test in `GeographyExplorer.test.tsx` asserts the button lives inside the map's overlay container, not the header row; confirmed to fail against the pre-fix code by stashing the change and re-running.

The original description follows.

---

### TD-83 (original) 🟠 The "up" button is unreachable once you descend — it scrolls out of view above the map

**Severity:** 🟠 High · **Effort:** S · **Found:** 2026-08-17, reported by the DM (twice: root → material plane, and again generally)

Descending from the root into a child map leaves the DM with no visible way
back. The button is not missing from the render tree — `GeographyExplorer`
renders a `BaseButton` with `t("up")` whenever `stack.length > 1`, and that
condition is satisfied — but it sits in a header row **above** the map, and the
map's own box is a full viewport tall (see TD-84). To see any of the map the DM
scrolls down inside the dashboard's `md:overflow-y-auto` column, and the header
— title, unpositioned count and the only exit from this map — scrolls away with
it. Until TD-84's height bug is fixed, the button is present, correct, and
unreachable.

**A second symptom confirms the reading.** The DM separately reported that the
page title is visible on the root map but "disappears" on a sub-map
(2026-08-18). `GeographyExplorer` renders `<PageTitle>{current.title}</PageTitle>`
unconditionally, so it cannot disappear — but it shares the header row with the
"up" button, and the two go out of view together. One header, two complaints.
(The DM also asked for a breadcrumb trail in that header. That is a separate,
deliberate reversal of SPEC-004 M7's no-breadcrumbs decision, recorded in
`ROADMAP.md`, not part of this fix.)

**Reproduce before fixing.** The above is the reading of the code, not a
verified repro; confirm the button really is rendered-but-scrolled rather than
not rendered at all (a broken descend that never pushes the stack would look
identical to the DM and would be a different bug entirely).

**Fix TD-84 first,** then re-check this one: a map that stops overflowing its
container may well take the header back into view and close this item for free.
If it does not, the answer is to stop relying on page chrome for map
navigation — put "up" in the map overlay with the other floating controls,
where it cannot scroll away from the thing it acts on.

**Related:** TD-82 would give the browser's own back button a meaning here,
which is a second, independent way out. It is not a substitute for a visible
control.

---

### TD-84 ✅ `WorldMap` is `h-screen` inside a padded column, so the bottom-right control stack is clipped below the fold — **DONE (2026-08-19)**

**Outcome:** [PR #189](https://github.com/pastorello/nextjs-campaign-settings/pull/189). One-class fix, as the write-up predicted: `WorldMap`'s root element is `h-full` now, not `h-screen`, so it fills `GeographyExplorer`'s `flex-1 min-h-0` slot instead of declaring its own viewport-sized height inside it. Regression test asserts the root carries `h-full` and not `h-screen`. Fixing TD-84 also removed TD-83's root cause, as that entry predicted it might.

The original description follows.

---

### TD-84 (original) 🟠 `WorldMap` is `h-screen` inside a padded column, so the bottom-right control stack is clipped below the fold

**Severity:** 🟠 High · **Effort:** S · **Found:** 2026-08-17, reported by the DM after the "modifica" button landed

Adding `MapOptionsButton` to `MapControls`' `extraControls` slot made the
floating column at the bottom right taller, and the DM now sees only the new
pencil button — zoom, reset and fullscreen are below the visible area. **The
new button did not cause this; it revealed it.**

`WorldMap`'s root element is `relative h-screen w-full overflow-hidden`
(`app/ui/geography/WorldMap.tsx:590`) — a full _viewport_ height — while it is
mounted inside `GeographyExplorer`'s `relative w-full flex-1 min-h-0` slot,
itself inside the dashboard layout's `grow p-6 md:overflow-y-auto md:p-12`
column, under a header row with `mb-4`. So the map's box starts roughly
150–200px down the viewport and is still 100vh tall: its bottom edge, and every
`absolute bottom-*` control anchored to it, lands that far below the fold.
`MapControls` (`bottom-24 sm:bottom-8 right-4`) grows _upward_ from that edge,
so the topmost item — the newly added pencil — is the only one that survives
into the visible area. `MapTileSwitcher` (`bottom-24 sm:bottom-8 left-4`) is
anchored the same way and should be checked in the same pass.

**The fix, in shape:** `h-full` instead of `h-screen`, so the map fills the
`flex-1 min-h-0` box that `GeographyExplorer` already sizes for it, rather than
declaring its own viewport-sized height inside it. Check the fullscreen path
while there — `MapControls`' fullscreen toggle uses the Fullscreen API on the
map element, which is where a viewport-sized height was plausibly wanted, and
that is the one case `h-full` must not break.

**A third symptom, reported 2026-08-18 and worth fixing in the same pass:**
`MapPOIPanel`'s desktop shell is `absolute top-0 left-0 h-full w-96`
(`MapPOIPanel.tsx:1031`), so it inherits the same wrong height and its lower
half — including the description field of the "add a place" form — is cut off
below the fold. Three independent-looking complaints, one `h-screen`.

**Verify at more than one viewport.** The mobile offset (`bottom-24`) exists to
clear something; confirm what, before flattening both breakpoints to the same
value.

**Same root cause as TD-83,** most likely fixed in the same change — but filed
separately because the symptoms are independent and either fix could land
without the other.

---

### TD-86 ✅ "Add marker" drops an ephemeral pin that cannot be removed and does not survive a reload — **DONE (2026-08-19)**

**Outcome:** [PR #190](https://github.com/pastorello/nextjs-campaign-settings/pull/190). Renamed to "Aggiungi un marker temporaneo" / "Add a temporary marker" in both catalogues, sublabel stating plainly it disappears on reload. A dismiss control was added — `clearMarkers`, wired from `useMapMarkers` into a small "clear temporary markers" button shown whenever any exist — as a proposal beyond what the DM asked for, not assumed; visible to every viewer, not DM-gated, per the DM's explicit note that this is a table-conversation tool.

The original description follows.

---

### TD-86 (original) 🟡 "Add marker" drops an ephemeral pin that cannot be removed and does not survive a reload

**Severity:** 🟡 Medium · **Effort:** S · **Found:** 2026-08-18, reported by the DM

The right-click menu's "Aggiungi marker" places a pin that the DM then cannot get
rid of, and that disappears on reload. Both are by construction:
`useMapMarkers` keeps markers in React state and a `useRef` map of Leaflet
handles, with no persistence anywhere; and `WorldMap` destructures only
`addMarker` from it (`WorldMap.tsx:159`), never the hook's own `removeMarker`.
The context-menu item is therefore add-only, and the state dies with the
component.

**Decided with the DM on 2026-08-18: keep the behaviour, fix the name.** The
ephemerality is the point — this is a scratch pin for reasoning about the map
out loud ("the party is about here, the dragon is about there"), not a record of
anything. What made it a defect was a label that promised persistence it never
had.

**So the fix is much smaller than this entry originally assumed:**

- Rename the menu entry to **"Aggiungi un marker temporaneo"** (and its English
  counterpart), in **both** `messages/it.json` and `messages/en.json`. The
  sublabel should say plainly that it disappears on reload.
- Give the marker a way to be dismissed — clicking it, or a "clear temporary
  markers" action. `useMapMarkers` already exposes `removeMarker`; `WorldMap`
  currently destructures only `addMarker` (`WorldMap.tsx:159`), so this is
  wiring, not new machinery. **The DM did not ask for this**, having accepted
  reload-to-clear; propose it, do not assume it.

**This one is for players too, not only the DM** (DM, 2026-08-18) — a scratch
marker is a table-conversation tool, so whatever role model lands must leave it
on the player side of the line. Recorded here because the accounts epic in
`ROADMAP.md` will otherwise default every map action to DM-only.

---

### TD-87 ✅ Zoom out does nothing on a child map — every map opens already at its minimum zoom — **DONE (2026-08-19)**

**Follow-up, 2026-12-11:** a loaded map now opens _filling_ its area (cover: `getBoundsZoom(bounds, true)`, exact thanks to `zoomSnap: 0`) and re-fills when the area resizes; the floor stays one step below that, so zooming out still works. The same change found that the floor was set _before_ the view: Leaflet's `setMinZoom` then started an animated, rAF-deferred zoom from the interim -2 up to the floor, which landed after the `fitBounds` and left every map at the floor — the image at about half the area. The floor now goes on after the view.

**Outcome:** [PR #189](https://github.com/pastorello/nextjs-campaign-settings/pull/189). The write-up's own reproduction steps confirmed the read exactly. Fixed with a `computeMinZoom(fitZoom, openZoom)` helper using Leaflet's own `getBoundsZoom(bounds)` rather than a hardcoded floor, guaranteeing the minimum sits strictly below whatever zoom the map opens at — recomputed both at the interim framing and again once the image loads and the bounds correct (TD-81), so a stale floor from the first pass can't survive the second.

**Traced to a genuine CI regression, not test flake, via the actual Playwright trace artifact rather than a guess.** The E2E suite failed deterministically on a right-click → "Add Place" interaction; the trace showed the click functionally landing (the POI panel ended up open) while Playwright's own `.click()` call kept losing the target to "element detached from the DOM, retrying." Root cause: the corrective re-fit this fix introduces (`map.fitBounds`/`setView`, fired from an async `image.once("load", …)` callback that can land at any point after mount) fires Leaflet's `movestart` event — identical to a real user drag — and `useMapContextMenu`'s existing close-on-movestart handler was closing an open right-click menu out from under the click whenever the image happened to finish loading mid-interaction. Fixed with `useMapContextMenu.runWithoutClosing(fn)`, which suppresses that handler only for the duration of a caller's own synchronous programmatic camera move; a genuine user drag/scroll still closes the menu. Regression tests: `useMapContextMenu.test.ts` (closes on a real `movestart`; does not close on one triggered inside `runWithoutClosing`; resumes closing afterward even if the wrapped call throws) and a `WorldMap.test.tsx` wiring test confirming both camera moves are actually routed through the wrapper rather than calling the map API directly.

The original description follows.

---

### TD-87 (original) 🟠 Zoom out does nothing on a child map — every map opens already at its minimum zoom

**Severity:** 🟠 High · **Effort:** S · **Found:** 2026-08-18, reported by the DM as "zoom out only works on the root map"

The image-loading effect (`WorldMap.tsx:565-570`) runs, for every map:

```
map.setMinZoom(0);
map.setZoom(0);
map.setMaxZoom(10);
map.setMaxBounds(bounds);
map.fitBounds(bounds);
map.setView(initialView, initialZoom);
```

`initialZoom` is `DEFAULT_MAP_INITIAL_ZOOM` = **-2** for every place, since
nothing writes `mapInitialZoom` (same root cause family as TD-81). Leaflet
clamps that to the minimum just set, so the map settles at zoom 0 — which _is_
its minimum. There is no room to zoom out, on any map, until the DM has zoomed
in first. `setMaxBounds(bounds)` compounds it by refusing to show anything
outside the (wrong, per TD-81) bounds.

**Why the root map appears to be the exception:** most likely because the DM
zooms in there before trying, which restores the margin. **Reproduce before
fixing** — open a child map, zoom in twice, then zoom out and see whether it
moves and stops at zoom 0. If it does, this reading is confirmed. If zoom out is
dead even from a zoomed-in state, the cause is elsewhere and this write-up is
wrong.

**The fix, in shape:** stop hardcoding the floor. Compute the minimum zoom from
the map's own bounds and the container size — Leaflet's `getBoundsZoom(bounds)`
gives exactly the zoom at which the image fits — and open at that, rather than
pinning `minZoom` to 0 and the view to a constant -2. Schedule with TD-81: both
are "the map's framing is a constant instead of a property of the image", and
fixing bounds without fixing zoom leaves the second half visibly broken.

---

### TD-95 ✅ The place panel is half-untranslated, with English strings hardcoded in the component — **DONE (2026-08-19)**

**Outcome:** [PR #190](https://github.com/pastorello/nextjs-campaign-settings/pull/190). All five named strings extracted into `messages/it.json`/`messages/en.json` under `geography.poiPanel`. "My Places" became "Luoghi di interesse" as the DM asked, with a matching English label chosen deliberately ("Places of Interest", echoing the existing `POICategory` terminology) rather than a literal re-translation of the old wording. The toast's hand-built English pluralisation was replaced with next-intl's plural support.

**The "check the neighbours" instruction found more than the one file.** `MapControls.tsx`'s tooltips and `MapLoadingSpinner.tsx`'s loading text were also hardcoded English, fixed in the same sweep. A further instance — `MapErrorBoundary.tsx`'s fallback UI — was found but correctly left for its own follow-up rather than scope-creeped in: it is a class component needing a structural wrapper, with no existing test coverage. That follow-up shipped separately as [PR #191](https://github.com/pastorello/nextjs-campaign-settings/pull/191).

The original description follows.

---

### TD-95 (original) 🟡 The place panel is half-untranslated, with English strings hardcoded in the component

**Severity:** 🟡 Medium · **Effort:** S · **Found:** 2026-08-18, reported by the DM

Opening "Aggiungi luogo" shows an Italian app with English labels in it.
`MapPOIPanel` does import `useTranslations` and does use `t` in places, but at
least five user-facing strings are written straight into the JSX: `"My Places"`
(`:341`), `"Clear"` (`:815`), `"Clear coordinates"` (`:656`),
`"Unplaced places (n)"` (`:830`), and a toast built by template literal,
`` `Cleared ${n} place${n !== 1 ? "s" : ""}` `` (`:556`) — which also hardcodes
English pluralisation, something the catalogue's own plural support exists to
handle.

**This is a straight violation of a standing rule**, not a gap in an unfinished
feature: `CLAUDE.md` says new user-facing copy goes in both catalogues and is
read through `next-intl`, never written into JSX. Same shape as TD-62, which
found hardcoded English POI category names, and a leftover the TD-21 bilingual
pass did not reach because this file came from the vendored map module.

**The DM also asked for a rename while we are here:** "My Places" becomes
**"Luoghi di interesse"** — so this is not a mechanical extraction of the current
wording, and the English catalogue needs a matching decision rather than
`"My Places"` copied across.

**Do not treat this as a rename-only change.** Sweep the whole file for
JSX-embedded copy before starting, and check the rest of
`app/modules/maps/components/**` in the same pass — if this file drifted, its
neighbours plausibly did too. A key added to one catalogue and not the other
fails CI's key-set check, which is the cheap safety net here.

---

### TD-94 ✅ The measurement tool reports haversine metres on a pixel-space map — **DONE (2026-08-20)**

**Outcome:** closed by [SPEC-015](./specs/015-map-grid-and-scale.md) T7
([PR #209](https://github.com/pastorello/nextjs-campaign-settings/pull/209)), not
patched in isolation — exactly as the supersession note below prescribed. The
grid model (T1–T5) first gave every map a scale worth converting into;
measurement was then rebuilt as `MapMeasureTool` on `measureDistanceInMeters` —
Euclidean in the map's own pixel space, then squares, then the scale's metres —
with the DM's click–track–click interaction. The vendored
`MapMeasurementPanel`/`useMeasurement` pair (the haversine path, plus an area
mode computing shoelace on pixel coordinates — the same disease) was deleted;
`calculateDistance` in `coordinates.ts` is untouched, per the write-up's own
"leave it alone" half — it is correct for real geography. The regression test
lives in `MapMeasureTool.test.tsx`: the point pair the old path read as
~33,000 km of longitude now labels as 27 km, from the grid. Without a configured
grid, measurement refuses with a one-line explanation rather than guessing.

The original description follows.

---

### TD-94 (original) 🟠 The measurement tool reports haversine metres on a pixel-space map, so every distance it gives is meaningless

> **Superseded 2026-08-18 by [SPEC-015](../specs/015-map-grid-and-scale.md) — do not
> patch this in isolation.** The bug is real and the diagnosis below stands, but the
> fix is not "swap haversine for a pixel distance": a pixel distance is still not a
> distance until the map carries a scale. SPEC-015 gives every map a grid and four
> named scales, and rebuilds measurement on top of that (its T7 carries this
> regression test). Fixing the formula alone would produce a confident number in
> pixels, which is the same class of wrong.

**Severity:** 🟠 High · **Effort:** M · **Found:** 2026-08-18, reported by the DM as "Misura seems not to work, or I have not understood it"

The DM could not tell whether the tool is broken or just opaque. It is broken,
and the mechanism is exact.

`LeafletMap` builds the map with `crs: L.CRS.Simple` (`LeafletMap.tsx:109`) —
the flat, unprojected coordinate system, correct for a hand-drawn fantasy map,
in which a coordinate pair is **a pixel position, not a place on a globe**.
`useMeasurement` then hands those pairs to `calculateDistance`
(`app/modules/maps/lib/utils/coordinates.ts:140`), which is the **haversine
formula on a sphere of radius 6371 km**: it reads `lat` as degrees of latitude,
`lng` as degrees of longitude, and returns metres.

So a click at pixel row 1200 is interpreted as latitude 1200°. The trigonometry
does not error — it wraps, repeatedly — and returns a confident number with no
relationship to anything on the map. This is not a precision problem to tune; the
formula is answering a different question from the one being asked.

**The two halves of a real fix:**

1. **Measure in the map's own space.** With `CRS.Simple` the honest primitive is
   Euclidean pixel distance (`map.distance()` already does the right thing under
   this CRS). Leave `calculateDistance` alone — it is correct for real geography
   and may have other callers — and give this path its own function rather than
   bending that one.
2. **Convert pixels into campaign units**, which is the DM's separate request for
   a map scale ("50 pixel = 4.5 km"). Without it the tool can only ever say "312
   pixels", which is honest but useless at the table. **That needs a per-map
   scale stored alongside the map**, so it is a data-model change and lives in a
   spec — see `ROADMAP.md`.

**Depends on TD-81.** Pixel distances only mean something if the map's bounds
actually match the image's pixels, which today they do not.

**The DM also proposed a clearer interaction** — click to start, the track draws
in red as the mouse moves, a second click ends it and drops a marker showing the
distance. Worth adopting; it is recorded with the scale work rather than here,
since this item is about the number being wrong, not about how it is collected.

---

### TD-85 ✅ The POI panel's list mode has no entry point, so positioning places and editing POIs are unreachable — **DONE (2026-08-27)**

**Outcome:** closed in two shipments, the split this item's own write-up asked for. [PR #190](https://github.com/pastorello/nextjs-campaign-settings/pull/190) (2026-08-19) put positioning where the DM already is — the "Posiziona luogo" right-click entry, its unpositioned count, disabled-not-hidden at zero — and took the count out of the header (TD-79). The remainder, POI edit and delete reachability, was deliberately deferred to the popover and shipped as [SPEC-016](./specs/016-place-popover.md): **T7** ([PR #223](https://github.com/pastorello/nextjs-campaign-settings/pull/223)) widened `PlacePopover` to a landmark variant whose "Modifica"/"Elimina" reach `MapPOIPanel`'s existing edit/delete machinery — the machinery was never the gap, the entry point was — with a new `editTarget` prop seeding the edit form from outside a list row for the first time.

**The "may end up with no callers at all" question was answered with evidence, not a guess (T9).** The list view stays: nothing _opens_ the panel in list mode, but the panel transitions there itself on save (`resetFormAfterSave`) and on backing out of the add form, and `e2e/map-poi-crud.spec.ts` had been walking that path since before this item was written. The popover duplicates the row's edit and delete, not Import, Export, Clear all or fly-to — and the add form needs somewhere to return to.

**The withdrawal this item ordered did happen**, in T9's second commit, once its stated condition ("the menu entry demonstrably works") was met by PR #190 plus T5's `map-unplace.spec.ts` driving the dropdown and its count end to end. Gone: the unplaced-children picker, its three props, `WorldMap`'s `handlePositionPlace`/`positioningPlace` crosshair-arming flow and the `handleMapClick` branch behind it, and the `geography.poiPanel.unplacedCount` key in both catalogues — with one guard test left behind so a second positioning affordance cannot grow back there.

**The "check while implementing" note is discharged too:** `handlePOIModeChange`'s `mode as "list" | "add"` cast is gone, and `poiPanelMode` is typed `ViewMode` — the state widened rather than the compiler lied to.

The original description follows, with the progress notes it accumulated while open.

---

### TD-85 (original) 🟠 The POI panel's list mode has no entry point, so positioning places and editing POIs are unreachable

**Severity:** 🟠 High · **Effort:** M · **Found:** 2026-08-18, from three separate DM reports that turned out to be one defect

**Shipped 2026-08-19 (PR #190), partially.** The "Posiziona luogo" context-menu
entry, its unpositioned count, and the disabled-not-hidden-at-zero behaviour are
all in. POI edit/delete reachability is deliberately still open — the write-up
below already says to decide that once TD-93's popover exists, not before, and
that stands.

Reported as three things: the DM cannot find the unpositioned places, cannot
position "Paradiso (Sole)" on the root map, and cannot edit or delete a POI once
created. All three are the same gap.

`MapPOIPanel` has two views. Its `"list"` view renders the POI list — each row
with its own edit and delete buttons (`MapPOIPanel.tsx:187` and `:197`) — and the
unplaced-children list with `onPositionPlace`, which is the entire TD-71 /
SPEC-005 positioning flow. Its `"add"` view renders the creation form.
**Only two things in the app open the panel, and both force `"add"` first:**
`handleContextMenuAddPOI` and `handleAreaDrawn` (`WorldMap.tsx:258` and `:379`)
each call `setPOIPanelMode("add")` immediately before `setIsPOIPanelOpen(true)`.
Nothing anywhere sets the panel open in `"list"` mode.

**So the feature is built, wired, unit-tested and unreachable.** Every prop the
list view needs is already passed from `WorldMap` — `pois`, `unplacedChildren`,
`onPositionPlace`, `onUpdatePOI`, `onDeletePOI`. What is missing is a button.

**The fix, decided with the DM on 2026-08-18** — and it is not the panel:

- **The unpositioned-places count comes out of the header.** The DM's reasoning:
  a label that reports a number without offering an action on it is noise. It
  goes, rather than becoming the button (which was this item's original
  counter-proposal, now rejected).
- **Positioning gets its own right-click entry, "Posiziona luogo."** Clicking it
  opens a dropdown of the places that are still unpositioned; picking one arms
  the existing positioning flow at the clicked point. **The count goes here**
  (DM, 2026-08-18) — beside the entry, as "how many are waiting", shown where the
  DM can act on it and nowhere else. That is the whole of what the removed header
  label was for; see TD-79. **When every place is
  already positioned the entry stays visible but disabled** — the DM asked for
  this explicitly, so that the absence of work is legible rather than the menu
  item silently disappearing.

That puts the action where the DM already is (right-clicking the spot they want
to fill), instead of behind a panel they have to open, read and then aim from.
**The DM confirmed on 2026-08-18 that this is the _single_ method.** The
unplaced-children list inside `MapPOIPanel` is therefore withdrawn with it, not
kept alongside — SPEC-005 §4 carries the matching note. Remove it in a follow-up
commit once the menu entry demonstrably works, not in the same one, so the
deletion is separable if the new path disappoints.

**POI edit and delete are a separate answer, and it is TD-93's popover** — the
DM's decision that clicking a place opens a popover carrying its description and
its actions. Which means the panel's list view may end up with no callers at
all; decide that at the end of both items, not now.

**Decided 2026-08-27 (SPEC-016 T9): the list view stays, and it never was
unreachable.** This item's own "no entry point" finding was about _opening_ the
panel in list mode, which nothing still does — but the panel transitions there
itself once open, on save (`resetFormAfterSave`) and on backing out of the add
form, and `WorldMap`'s controlled `mode`/`onModeChange` pair follows it.
`e2e/map-poi-crud.spec.ts` has been exercising that path since before this item
was written. The popover (SPEC-016 T7) duplicates the row's edit and delete, not
the rest of the view: Import, Export, Clear all and fly-to have no other home,
and the add form needs somewhere to return to.

**The withdrawal this item ordered is done (SPEC-016 T9, second commit).** The
condition was "once the menu entry demonstrably works" — PR #190 shipped it, and
SPEC-016 T5's `map-unplace.spec.ts` drives the dropdown and its count end to end,
so it has. Gone with the panel section: its three props, `WorldMap`'s
`handlePositionPlace` / `positioningPlace` crosshair-arming flow and the
`handleMapClick` branch behind it, the `geography.poiPanel.unplacedCount` key in
both catalogues, and the unit blocks that covered them (one guard test left in
`MapPOIPanel.test.tsx` so a second positioning affordance cannot grow back
there). `useUnplacedChildren` is untouched — "Posiziona luogo" is its only
reader now.

**Check while implementing:** `handlePOIModeChange` (`WorldMap.tsx:423`) takes
`"list" | "add" | "edit"` and stores it with `setPOIPanelMode(mode as "list" | "add")`.
The runtime value passes through intact, so this is not believed to be the cause
of anything the DM sees — but the cast is a lie to the compiler of exactly the
kind `CLAUDE.md`'s rule 3 exists to prevent, and it sits in the middle of the
code this item touches. Widen the state's type instead of casting.

---

### TD-96 ✅ The map's right-click menu carries two entries the model has outgrown — **DONE (2026-08-27)**

**Outcome:** closed in two halves, for exactly the reason this item gave. "Copia coordinate" was unblocked and went with [PR #190](https://github.com/pastorello/nextjs-campaign-settings/pull/190) (2026-08-19). "Collega un personaggio esistente" waited for its replacement to exist and went with [SPEC-016](./specs/016-place-popover.md) T8 ([PR #224](https://github.com/pastorello/nextjs-campaign-settings/pull/224)), once `PlacePopover` was mounting its own `AttachEntityButton` pre-filled with the _clicked_ place (T4) or landmark (T7) rather than the currently-viewed parent. `WorldMap`'s own instance and its `isAttachEntityOpen` state went with the entry — the entry was that instance's only trigger.

**The pre-removal check this item prescribed is what made the removal correct, and it overturned the item's own expectation.** No e2e spec drove the menu through either entry, and **no message key was orphaned**: the attach entry never had a label key of its own — `WorldMap` passed it `geography.attachEntity.trigger`, which `AttachEntityButton` also reads as its modal's title. Both catalogues are untouched, deliberately; removing that key would have blanked the modal heading rather than cleaned up drift.

**Consequence worth stating:** the place _currently being viewed_ can no longer be attached to from its own map — only from its marker's popover one level up, or from the admin list's per-row button. That is this item's stated intent (no attaching to "a location you cannot see the contents of"), and it makes the root unattachable from the map entirely, consistent with SPEC-016 §5's edge case that the root never gets a popover.

The original description follows, with the progress note it accumulated while open.

---

### TD-96 (original) 🟢 The map's right-click menu carries two entries the model has outgrown

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-08-18, reported by the DM

**Shipped 2026-08-19 (PR #190), partially.** "Copia coordinate" is gone.
"Collega un personaggio esistente" is untouched, on purpose — removing it now
would make attaching an entity unreachable until TD-93's popover exists to
replace it.

Two entries the DM wants gone, for two different reasons:

- **"Collega un personaggio esistente."** Attaching an NPC or deity becomes an
  action inside the place's own popover (TD-93), where the DM can see what is
  already there. Doing it from a right-click on empty map space asks them to
  attach an entity to a location they cannot see the contents of. **Blocked on
  the popover shipping** — remove the entry when its replacement exists, not
  before, or the operation becomes unreachable in between.
- **"Copia coordinate."** The DM sees no purpose for it. Given `CRS.Simple`, what
  it copies is a raw pixel pair meaningful only to someone debugging the map, and
  nothing in the app asks the DM to paste coordinates anywhere. **Not blocked on
  anything** — it can go on its own.

**Check before removing either:** whether an e2e spec drives the menu through
these entries, and whether their message keys are referenced anywhere else. Keys
left behind in the catalogues after the JSX goes are exactly the kind of drift
this register exists to prevent — remove them from **both** `it.json` and
`en.json` in the same commit.

---

### TD-93 ✅ An already-positioned place or attached entity can be positioned again elsewhere — **DONE (2026-08-27)**

**Outcome:** the invariant is enforced by the database, in the only form the database can actually enforce it — a guarded write, not a constraint and not a trigger. The pre-state travels inside `updateMany`'s `where` (`{ id, zoneId: null, poiId: null }` for an entity, `{ id, lat: null }` for a place), so Postgres itself is what refuses the second placement and nothing can interleave between a check and an update. Three mutations carry it: `npc/assignLocation`, `deities/assignLocation` and `updateZonePosition`. Refusals return a typed `code: "alreadyPlaced"` beside the field errors (`MutationRefusalCode`), and the caller renders the message from both catalogues (ADR-0007) rather than showing the data layer's English prose.

**Why not a trigger, which is what "the database half" first suggests.** The invariant is about a _transition_ (`null` → non-null is fine, non-null → non-null is not), and a `CHECK` constraint cannot see the old row — so the only true schema-level version is a trigger. A trigger would refuse writes that must be allowed: `deletePlace` reparents an attached entity with `zoneId: grandparentId` while its `zoneId` is already non-null (rule 3, SPEC-010), and every SPEC-005 drag rewrites `lat`/`lng` on a row that already has them. Neither is distinguishable from a second placement at the row level. The guard therefore lives where the intent is known, and stays atomic by putting the predicate in the statement.

**`updateZonePosition` had to learn the difference between placing and moving**, which it never carried: `{ id, lat, lng }` served both the "Posiziona luogo" flow and marker drags. It now takes a required `intent: "place" | "reposition"` — required, not defaulted, so every call site is a compiler error until it says which it means. Only `"place"` is guarded; repositioning stays free, as SPEC-016 §6 said it would.

**One addition beyond the item, for the reason the item itself gives** ("the constraint needs the un-place action to exist, or it turns a recoverable mistake into a dead end"): `AssignLocationModal`'s zone select had no "none" entry, so on the NPC and deity pages an entity could be given a location but never relieved of one — the only removal was the map popover's X (SPEC-016 T4). The refusal would have been a dead end on those two surfaces. The entry is `common.locationModal.zoneNoneOption` in both catalogues.

**Verification:** unit tests on all three mutations assert the guard is in the `where` rather than in a preceding read, and that clearing is never guarded. `e2e/entity-location-invariant.spec.ts` proves it against a real Postgres — attach an NPC, then save the same modal unchanged and watch the database refuse it — which is the distinction TD-69's entry insists on: a mock proves our error handling, not the database's behaviour. A missing row is reported as missing rather than as "already placed", at the cost of one read on the failure path only.

**Found while doing it, not caused by it: [TD-102](./TECH_DEBT.md).** An unplaced landmark passes `useUnplacedChildren`'s kind filter and reaches `updateZonePosition`, which writes to `zone` — a cross-table id confusion this item's guard narrows but does not close.

The original description follows.

---

### TD-93 (original) 🟠 An already-positioned place or attached entity can be positioned again elsewhere

**Severity:** 🟠 High · **Effort:** M · **Found:** 2026-08-18, reported by the DM

The DM's rule: something already placed somewhere must be removed from there
before it can be placed anywhere else. Today nothing enforces that. Positioning
writes `lat`/`lng` onto the place, and attaching an entity writes its location
reference; neither checks whether the thing already has one, so the second
placement silently wins and the first is lost with no warning and no record.

**This is the same class of defect as TD-69**, which added a unique constraint on
`poi.linkedType`/`linkedId` after finding that a second pin per NPC was silently
possible — and it is worth reading that item's archive entry before designing
this one, because the shape of the answer is likely the same.

**Both open questions were answered by the DM on 2026-08-18, and the answer
arrived as an interaction design rather than a rule.** Clicking a place opens a
popover showing its description and, from there:

- **"Rimuovi definitivamente"** and **"Sposta nei luoghi non posizionati"** —
  two distinct destructive-ish actions, deletion versus un-placing.
- **The entities present at that place** (NPCs and deities), each with an **X**
  that sends it back to the pool of unattached entities.
- **A control to attach an NPC or deity to this place**, which is where that
  operation lives from now on — not in the map's right-click menu (see TD-96).

**This answers question 1 as "refuse, and provide the removal":** placement of an
already-placed thing is blocked, and un-placing is a first-class action one click
away rather than a thing the DM has to reverse-engineer. **It answers question 2
as "both"**, while confirming they stay two mechanisms — the place's own
`lat`/`lng` for "sposta nei luoghi non posizionati", the entity's location
reference for the per-entity X.

**The popover itself is a feature, not this item.** It is recorded in
`ROADMAP.md` as a spec candidate, because it also absorbs two earlier reports
(attaching entities from the place rather than the map, and seeing what lives at
a place) and because designing a destructive-action surface deserves the spec
template's edge-case section. **What stays here is the invariant**: the database
half, so that "already placed" cannot be violated by whichever code path writes
next, and a message in both catalogues explaining the refusal.

**Sized M, not S,** because a UI-only check is not worth doing: the UI is the
path that has already failed here once. **Sequence it after the popover spec** —
the constraint needs the un-place action to exist, or it turns a recoverable
mistake into a dead end.

---

### TD-101 ✅ Marker drag repositioning never fires `dragend`; its e2e spec was green on a vacuous assertion — **DONE (2026-08-27)**

**Outcome: the drag was never broken — the marker was unreachable, and only in the test's own geometry.** This item's first job was to establish whether a real DM is affected or only Playwright's synthetic mouse. Neither, as it turns out: the product is fine, and the harness is fine too. `e2e/map-place-repositioning.spec.ts` created its POI by right-clicking the map at `{x: 300, y: 200}`, and `MapPOIPanel` — open in list view for the whole drag, because a save returns it there — is `absolute top-0 left-0 h-full w-96 … z-[1000]`, covering the map's leftmost 384px. The marker landed underneath it. `document.elementFromPoint` at the marker's centre returned the panel's header-image gradient, so `page.mouse.down()` pressed the panel, and `dragend` never fired.

**What the probe established, in order** (a throwaway spec, deleted after):

1. Leaflet's drag machinery was armed the whole time — the icon carried `leaflet-marker-draggable`, its `_leaflet_events` held the `mousedown` listener, and computed `pointer-events` was `auto`. So `draggable: true` on `usePOIManager.createMarker` and `useNavigableChildren` was doing its job; neither hook needed changing.
2. A purely synthetic `mousedown`/`mousemove`/`mouseup` on the icon moved the marker **even in the covered case** — synthetic events go straight to the element and never consult what is painted on top, which is precisely why they proved nothing about the real gesture.
3. Moving the creation point clear of the panel (`{x: 600, y: 300}`) makes the same real-mouse gesture work end to end: the icon's `transform` advances between mouse steps, `dragend` fires, the optimistic row update lands, and the position survives a reload.

**The spec is a real test now, not re-greened.** It is `test`, not `test.fixme`; both readings still come from the panel row, like for like, so the two-formatter trap this item was opened over cannot come back. It also asserts the optimistic row change _before_ the reload, which keeps "the drag never happened" (TD-101's actual failure) distinguishable from "the drag happened but was not saved". Verified by breaking the wiring on purpose: renaming `usePOIManager`'s `dragend` listener fails the spec at that first assertion, and it passes again restored.

**The register was right to insist on the harness-versus-product question before any fix.** Had the spec been "repaired" by loosening the comparison, or the hooks by rewiring a drag that already worked, both would have been changes to code that was correct.

**One durable note came out of it**, recorded in [`TESTING.md`](./TESTING.md) §E2E as a third selector trap: the POI panel overlays the map's leftmost 384px whenever it is open, so any map spec driving a real mouse gesture has to place its target clear of it.

The original description follows.

### TD-101 (original) 🟠 Marker drag repositioning never fires `dragend`; its e2e spec was green on a vacuous assertion

**Severity:** 🟠 High · **Effort:** M · **Found:** 2026-08-22, while fixing the
CI break SPEC-016 T7 caused in `map-place-repositioning.spec.ts`

TD-71 / SPEC-005 §5.B — "a DM can drag an already-placed marker to a new spot,
and the new position persists" — does not work, and the e2e spec written to
prove it never could have caught that.

**Why the spec passed anyway.** It read the "before" position from the panel
row (`formatDecimalDegrees(…, 4)` → `"1890.8620, 344.0000"`) and the "after"
position from the marker's native Leaflet popup (`toFixed(6)` →
`"1890.862000, 344.000000"`). Two different formatters over the same numbers,
so `expect(after).not.toBe(before)` was true no matter what the drag did.
SPEC-016 T7 deleted that popup (a landmark click opens the place popover now,
which never shows raw coordinates), which forced both readings onto the panel
row — and comparing like with like, it fails.

**What actually happens.** A probe run on 2026-08-22 recorded the marker's
on-screen bounding box as `{x: 588, y: 129}` both before and after the drag
gesture, and the panel row unchanged immediately after it, before any reload.
So the marker never moves and no optimistic update is committed: `dragend`
never fires. This is not a failure to persist a completed drag.

**Not a SPEC-016 regression.** The same row-based assertion fails identically
with `app/modules/maps/hooks/usePOIManager.ts` reverted to pre-T7 `main` and
everything else left in place (checked that way round, 2026-08-22). T7 only
removed the popup that was hiding it.

**What is not yet known, and is this item's first job:** whether the drag is
broken for a real DM in a browser, or only under Playwright's synthetic mouse
failing to drive Leaflet's `L.Draggable`. The spec's own comment already flags
this as the one interaction in the suite that needs Leaflet's real drag
handling rather than a `dispatchEvent` shortcut, so a harness-only explanation
is plausible — but `draggable: true` is set on both the POI marker
(`usePOIManager.createMarker`) and the navigable one
(`useNavigableChildren`), and neither has been verified by hand. Establish
that first: it decides whether this is a product bug or a test-harness one,
and the two have very different fixes.

`e2e/map-place-repositioning.spec.ts` is `test.fixme` until then, with the
row-based reading left in place so that un-`fixme`ing it yields a real test.
Do not re-green it by comparing two formatters again.

### TD-102 ✅ An unplaced landmark is offered in "Posiziona luogo", and positioning it writes to the `zone` table — **DONE (2026-08-30)**

**Outcome: landmarks route to their own table, and an id that matches nothing is refused rather than guessed at.** The register left the choice open as a product question — filter unplaced landmarks out of the dropdown, or route them to the landmark mutation — and the DM answered it by rejecting the premise of the cheaper option: an unplaced thing must stay re-placeable, because there is nowhere else it can be reached from. So the picker keeps offering them and the write goes to `poi`.

**The discriminator is sound, and that was worth establishing before relying on it.** `kind === "poi"` on a `PlaceChild` means "this row came from the `poi` table", not "this row is conventionally a landmark":

- `fetchPlaceChildren` hardcodes `kind: "poi"` for every `poi` row — the column no longer exists there (SPEC-008 T8 dropped it);
- `placeSchema.kind` is `z.enum(NAVIGABLE_PLACE_KINDS)`, so `createPlace` cannot write it to a zone, and `createRootPlace` hardcodes `"region"`. Those are the only two writers of `zone.kind`;
- migration `20260808180000_reshape_poi_into_landmark_table` copied only navigable-kind rows into `zone` and deleted the rest, so no legacy row carries it either.

**New: [`placeLandmark.ts`](../app/lib/data/maps/placeLandmark.ts).** Deliberately not an extension of `updatePoi`, and deliberately without `updateZonePosition`'s `intent` discriminator: this mutation _is_ the placement, so there is no second meaning to pass in wrong. It runs SPEC-009 §7's point check against the landmark's own zone (the same `checkPointPlacement` `createPoi` uses) and carries TD-93's guard as `poi.updateMany({ where: { id, lat: null } })` — Postgres refuses a second placement, not a dropdown snapshot that may be minutes old.

**Its refusal deliberately says less than the zone one.** `placeAlreadyPositioned` ends with "move it back to the unpositioned places first"; SPEC-016 T5's un-place action exists for navigable places only, so a landmark reusing that copy would point the DM at a control that is not there. New key `landmarkAlreadyPositioned`, in both catalogues, stops at the fact.

**A missing row is now refused, not defaulted.** `handleContextMenuPositionPlace` used to fall through to `updateZonePosition` when the chosen id matched nothing in its own list. Defaulting to a table is the whole defect in miniature, so it toasts and writes nothing.

**First e2e for SPEC-005 §5.A's picker flow.** [`e2e/map-place-unplaced-landmark.spec.ts`](../e2e/map-place-unplaced-landmark.spec.ts). SPEC-005 §10 T7 recorded that this flow could not be tested end to end, because nothing the running app did produced a row without coordinates. SPEC-010 T1 changed that — deleting a place reparents its landmarks and clears their position — so the spec walks that path rather than seeding a row behind the app's back: create a region with a map, put a landmark in it, delete the region, then place the orphaned landmark from the dropdown. Against the pre-fix code it fails at the last step, since the landmark's id matches no _unpositioned_ zone.

**What this did not fix, and what came out of it.** The dropdown's enabled state still comes from a tree-wide count while its contents are scoped to the current place — filed as TD-103, found by the DM hitting it in the app while this item was open. And the deeper design question the DM raised in the same conversation — that the unplaced pool should be one pool across all maps, since there is otherwise no way to move a place from one map to another — is recorded in [`ROADMAP.md`](./ROADMAP.md), not here: it is re-parenting, cycle refusal and ADR-0010's entity invariant, which is spec work rather than a debt item.

### TD-102 (original) 🟠 An unplaced landmark is offered in "Posiziona luogo", and positioning it writes to the `zone` table

**Severity:** 🟠 High · **Effort:** S · **Found:** 2026-08-27, reading every path that writes a position while building TD-93

`useUnplacedChildren` filters `fetchPlaceChildren`'s merged rows on
`lat === null` and `isPlaceKind(row.kind)` — and `PLACE_KINDS` includes
`"poi"`, so an unplaced **landmark** passes the filter. `MapContextMenu`
renders every entry it is handed with no kind filter of its own, and
`WorldMap.handleContextMenuPositionPlace` calls `updateZonePosition`, which
writes to `zone`. Zone ids and landmark ids are separate sequences, so
choosing an unplaced landmark there addresses whichever `zone` row happens to
carry the same id — a different place entirely, or none.

**Reachable in-app, not hypothetical:** `deletePlace` reparents a deleted
place's landmarks to the grandparent with `lat: null, lng: null` (SPEC-010
T1), which is exactly how an unplaced landmark comes to exist.

**TD-93's guard narrows this but does not close it.** A placement now matches
only a zone that is itself unpositioned, so the common case fails loudly
(`"This place does not exist."` or the already-positioned refusal, both about
a row the DM never chose). An unpositioned zone sharing the id is still moved
silently.

**The fix, in shape:** filter the list by `isNavigablePlaceKind` where it is
built — a landmark has no context-menu positioning path of its own today — or
route landmark rows to `updatePoi` instead. Which of the two is a product
question (should an unplaced landmark be re-placeable from the context menu
at all?), so ask the DM before building rather than picking the cheaper one.

---

## Index of every closed item

The summary table's closed rows, moved out of [`TECH_DEBT.md`](./TECH_DEBT.md) on
2026-09-22 so that file holds the work queue alone. Verbatim, in register order.

| ID     | Title                                                                                                          | Severity             | Effort | Phase |
| ------ | -------------------------------------------------------------------------------------------------------------- | -------------------- | ------ | ----- |
| TD-01  | ✅ Unauthenticated delete endpoints and Server Actions                                                         | ~~🔴 Critical~~ done | M      | 1     |
| TD-02  | ✅ No input validation, incl. TD-02b's remaining boundaries                                                    | ~~🔴 Critical~~ done | M      | 1–2   |
| TD-03  | ✅ Test suite does not run                                                                                     | ~~🔴 Critical~~ done | M      | 1     |
| TD-04  | ✅ TypeScript errors on `tsc --noEmit`                                                                         | ~~🔴 Critical~~ done | S      | 1     |
| TD-05  | ✅ No ESLint config, no Prettier, no CI                                                                        | ~~🟠 High~~ done     | S      | 1     |
| TD-06  | ✅ Dead code and tutorial leftovers                                                                            | ~~🟠 High~~ done     | S      | 1     |
| TD-07  | ✅ `next`/`react` pinned; single lockfile                                                                      | ~~🟠 High~~ done     | S      | 1     |
| TD-08  | ✅ Metadata and query layer typed; zero `any`, rule is an error                                                | ~~🟠 High~~ done     | M      | 2     |
| TD-09  | ✅ Quartets collapsed into EntityList / EntityLibrary / EntityForm                                             | ~~🟠 High~~ done     | L      | 2     |
| TD-10  | ✅ Toasts (client) vs `logServerIssue` (server) replace the stub                                               | ~~🟠 High~~ done     | M      | 2     |
| TD-11  | ✅ Timestamps + `@@index([nome])`; relations still deferred                                                    | ~~🟡 Medium~~ part   | M      | 2     |
| TD-12  | ✅ Filter list declared once; count and rows can no longer diverge                                             | ~~🟡 Medium~~ done   | S      | 2     |
| TD-13  | ✅ Typed errors with `cause`; 404 vs 500; toasts via TD-10                                                     | ~~🟡 Medium~~ done   | M      | 2     |
| TD-14  | ✅ Map POIs persisted only to `localStorage`                                                                   | ~~🟡 Medium~~ done   | M      | 3     |
| TD-15  | ✅ `e2e/a11y.spec.ts` — zero axe violations, keyboard focus ring                                               | ~~🟡 Medium~~ done   | M      | 2     |
| TD-16  | ✅ Inconsistent formatting                                                                                     | ~~🟢 Low~~ done      | S      | 1     |
| TD-17  | ✅ README does not match reality                                                                               | ~~🟢 Low~~ done      | S      | 1     |
| TD-18  | ✅ `copy-webpack-plugin` forces webpack over Turbopack                                                         | ~~🟢 Low~~ done      | S      | 3     |
| TD-19  | ✅ Mixed Italian/English identifiers (residual set → TD-33)                                                    | ~~🟠 High~~ done     | L      | 2     |
| TD-20  | ✅ Every flag on, incl. `noUncheckedIndexedAccess` (`noUnusedLocals` rejected)                                 | ~~🟡 Medium~~ done   | M      | 2     |
| TD-21  | ✅ UI strings hardcoded; app must ship in it + en                                                              | ~~🟠 High~~ done     | L      | 2     |
| TD-22  | ✅ Lint warnings 293 → 0; every rule back to `error`                                                           | ~~🟠 High~~ done     | M      | 2     |
| TD-23  | ✅ Migration drift patched forward; migrations match the schema                                                | ~~🟠 High~~ done     | S      | 1     |
| TD-24  | ✅ Playwright harness + specs; `e2e` job blocking in CI                                                        | ~~🟠 High~~ done     | M      | 1     |
| TD-25  | ✅ Startup reachability check; 503 distinct from 500                                                           | ~~🟡 Medium~~ done   | S      | 2     |
| TD-26  | ✅ `sottoclassi` / `circolo` duplication resolved                                                              | ~~🟡 Medium~~ done   | S      | 2     |
| TD-27  | ✅ Hidden `classi=0` filter on the spells list removed                                                         | ~~🟠 High~~ done     | S      | 2     |
| TD-28  | ✅ Seed ids removed; the database assigns them, as the UI does                                                 | ~~🟠 High~~ done     | S      | 2     |
| TD-29  | ✅ Loading skeleton was the tutorial's invoices table                                                          | ~~🟡 Medium~~ done   | S      | 2     |
| TD-30  | ✅ Public list pages actually stream; skeleton matches the content                                             | ~~🟡 Medium~~ done   | S      | 2     |
| TD-31  | ✅ `sortSelectOptions` mutated shared `PageMeta.options` in place                                              | ~~🟡 Medium~~ done   | S      | 2     |
| TD-32  | ✅ E2E job spent 9m a run on `playwright install-deps`                                                         | ~~🟠 High~~ done     | S      | 1     |
| TD-33  | ✅ Italian identifiers TD-19 missed — 16 across 14 files + a directory                                         | ~~🟡 Medium~~ done   | S      | 2     |
| TD-34  | ✅ CI actions pinned to a deprecated Node 20 runtime; Node 22 → 24                                             | ~~🟢 Low~~ done      | S      | 2     |
| TD-35  | ✅ E2E specs assert hardcoded Italian copy instead of reading the catalogue                                    | ~~🟡 Medium~~ done   | M      | 2     |
| TD-36  | ✅ `proxy.ts` matcher let `.jpg` through the auth/i18n gate, breaking map tiles                                | ~~🟠 High~~ done     | S      | 2     |
| TD-37  | ✅ `authenticate()` and `app/lib/connections/**` are 0% covered — the login and DB-bootstrap path              | ~~🟠 High~~ done     | S      | 2     |
| TD-38  | ✅ `fetch*`/`get*Count` untested for deities, magicitems, npc — data layer at 51%, target 90%                  | ~~🟠 High~~ done     | S      | 2     |
| TD-39  | ✅ Pure functions in `app/lib/utils/**` at 51%, target 95% — cheapest real coverage in the project             | ~~🟡 Medium~~ done   | S      | 2     |
| TD-40  | ✅ Metadata correctness untested — `npcMeta`/`deityMeta` at 14%/25%, target 80%                                | ~~🟡 Medium~~ done   | S      | 2     |
| TD-41  | ✅ `app/lib/hooks/**` at 52%, target 70% — `useFilterController` entirely untested                             | ~~🟡 Medium~~ done   | S      | 2     |
| TD-42  | ✅ `app/ui/**` behaviour untested — domain forms/cards/libraries at ~0%, target 60%                            | ~~🟢 Low~~ done      | L      | 2     |
| TD-43  | ✅ `app/modules/maps/**` geometry and hooks near 0%, target 50%                                                | ~~🟢 Low~~ done      | M      | 2     |
| TD-44  | ✅ Re-measured coverage with `coverage.all: true`; re-scoped the 70% gap as TD-45/TD-46                        | ~~🟡 Medium~~ done   | S      | 2     |
| TD-45  | ✅ Page-level route components (`app/[locale]/dashboard/**`, `app/ui/geography`) covered                       | ~~🟡 Medium~~ done   | M      | 2     |
| TD-46  | ✅ `app/modules/maps/components/**` (Leaflet rendering, 737 lines) Vitest coverage — Tier 1 and Tier 2 done    | ~~🟡 Medium~~ done   | L      | 2     |
| TD-58  | ✅ Dependabot grouped a major ESLint bump into the dev-dependencies group, breaking CI                         | ~~🟠 High~~ done     | S      | 3     |
| TD-59  | ✅ `prisma` CLI and `@prisma/client`/`@prisma/adapter-pg` could bump independently, breaking the build         | ~~🟠 High~~ done     | S      | 3     |
| TD-61  | ✅ Option-backed `Int` fields accept any number; an out-of-list value renders as a blank cell                  | ~~🟠 High~~ done     | S      | 3     |
| TD-62  | ✅ POI category names are hardcoded English and reach the UI — a TD-21 leftover                                | ~~🟢 Low~~ done      | S      | 3     |
| TD-63  | ✅ Local dev DB's migration history had a gap `migrate dev`/`migrate deploy` couldn't get past                 | ~~🟡 Medium~~ done   | S      | 3     |
| TD-64  | ✅ `WorldMap.tsx`'s async-effect map-loading pattern trips `react-hooks/set-state-in-effect`                   | ~~🟢 Low~~ done      | S      | 3     |
| TD-65  | ✅ `DATABASE_URL` in this dev environment isn't a throwaway DB — e2e debris landed in real data                | ~~🟡 Medium~~ done   | S      | 3     |
| TD-66  | ✅ `UPLOAD_DIR`'s relative default silently splits map-image files from the DB rows referencing them           | ~~🟡 Medium~~ done   | S      | 3     |
| TD-67  | ✅ "Add to My Places" context-menu label is misleading — it creates any kind, not just a POI                   | ~~🟢 Low~~ done      | S      | 3     |
| TD-68  | ✅ `MapPOIPanel`'s Close button is unclickable — a same-`z-index` overlay intercepts the click                 | ~~🟠 High~~ done     | S      | 3     |
| TD-69  | ✅ `poi.linkedType`/`linkedId` has no unique constraint — a second pin per NPC/deity is silently possible      | ~~🟠 High~~ done     | S      | 3     |
| TD-70  | ✅ No rendering path exists for `deity`/`npc` pins on the map, even once positioned                            | ~~🟡 Medium~~ done   | M      | 3     |
| TD-71  | ✅ No way to position or edit a place that already exists — only newly-created ones get coordinates            | ~~🟠 High~~ done     | L      | 3     |
| TD-72  | ✅ `usePOIManager.ts`/`useNavigableChildren.ts` marker HTML uses inline `style`, not Tailwind classes          | ~~🟢 Low~~ done      | S      | 3     |
| TD-73  | ✅ `.env.test.example`'s documented e2e setup (`prisma db push`) leaves a fresh DB unable to seed              | ~~🟡 Medium~~ done   | S      | 3     |
| TD-74  | ✅ `pageMetaFields` spread four domain metas into one flat object — a name collision silently discarded one    | ~~🟡 Medium~~ done   | S      | 3     |
| TD-75  | ✅ `pnpm test` fails on a clean checkout — one suite needs a `DATABASE_URL` that only CI provides              | ~~🟡 Medium~~ done   | S      | 3     |
| TD-76  | ✅ `renderRichText` injects stored text as raw HTML with no sanitisation                                       | ~~🟡 Medium~~ done   | S      | 3     |
| TD-77  | ✅ An entity's location is resolved through two unreconciled read paths                                        | ~~🟡 Medium~~ done   | S      | 3     |
| TD-78  | ✅ The NPC admin list's Fazione header filters again, from the option bundle `EntityList` already resolved     | ~~🟢 Low~~ done      | M      | 3     |
| TD-79  | ✅ The unpositioned-places count doesn't distinguish "blocked on the parent's map" from any other cause        | ~~🟢 Low~~ done      | S      | 3     |
| TD-80  | ✅ Deity, magic-item, and faction create/update Server Actions lack unit and e2e test coverage                 | ~~🟡 Medium~~ done   | M      | 2     |
| TD-81  | ✅ Maps framed to the image's own aspect ratio instead of a square default                                     | ~~🟠 High~~ done     | M      | 4     |
| TD-82  | ✅ The place in view writes `?place=` on every hop; a reload reopens the same map, back leaves it              | ~~🟡 Medium~~ done   | S      | 4     |
| TD-83  | ✅ "Up" anchored to the map's own overlay container, not the scrolling page header                             | ~~🟠 High~~ done     | S      | 4     |
| TD-84  | ✅ `WorldMap` sized to its container (`h-full`) instead of the viewport                                        | ~~🟠 High~~ done     | S      | 4     |
| TD-85  | ✅ "Posiziona luogo" ships (PR #190); POI edit/delete reachable from SPEC-016's popover; list view kept        | ~~🟠 High~~ done     | M      | 4     |
| TD-86  | ✅ Renamed to "marker temporaneo", dismissable — ephemerality kept, by design                                  | ~~🟡 Medium~~ done   | S      | 4     |
| TD-87  | ✅ Zoom floor computed from the map's own bounds instead of a hardcoded 0                                      | ~~🟠 High~~ done     | S      | 4     |
| TD-88  | ✅ Sidebar scroll container added; sign-out and locale switcher reachable                                      | ~~🟠 High~~ done     | S      | 4     |
| TD-89  | ✅ `group` ancestor added; chevron rotates on all five disclosure cards                                        | ~~🟢 Low~~ done      | S      | 4     |
| TD-90  | ✅ Icon rotates in a square box now, not the wrapper — incl. two unreported instances found                    | ~~🟢 Low~~ done      | S      | 4     |
| TD-91  | ✅ Places and factions counted; every place in the tree, per the DM                                            | ~~🟡 Medium~~ done   | S      | 4     |
| TD-92  | ✅ Every card links to its domain list via the locale-aware `Link`                                             | ~~🟢 Low~~ done      | S      | 4     |
| TD-93  | ✅ Guarded writes refuse a second placement; un-placing and clearing are the way back                          | ~~🟠 High~~ done     | M      | 4     |
| TD-94  | ✅ Closed by SPEC-015 T7 — measurement rebuilt on the grid, haversine path deleted, regression test in place   | ~~🟠 High~~ done     | M      | 4     |
| TD-95  | ✅ POI panel + neighbours (`MapControls`, `MapLoadingSpinner`, `MapErrorBoundary`) swept into both catalogues  | ~~🟡 Medium~~ done   | S      | 4     |
| TD-96  | ✅ Both entries gone — "Copia coordinate" with PR #190, "Collega personaggio" with SPEC-016 T8                 | ~~🟢 Low~~ done      | S      | 4     |
| TD-97  | ✅ `MagicItemType`'s nine members are still Italian identifiers — a TD-33 miss                                 | ~~🟢 Low~~ done      | S      | 4     |
| TD-98  | ✅ Prettier no longer reaches other sessions' worktrees under `.claude/`                                       | ~~🟢 Low~~ done      | S      | 4     |
| TD-99  | ✅ A fresh worktree's `pnpm install` postinstall (`prisma generate`) fails for lack of `DATABASE_URL`          | ~~🟢 Low~~ done      | S      | 4     |
| TD-100 | ✅ The context menu closes on the DM's `dragstart`/`zoomstart`, not on every `movestart`                       | ~~🟡 Medium~~ done   | M      | 4     |
| TD-101 | ✅ Marker drag repositioning: the marker was under the panel, not undraggable; its e2e spec is real now        | ~~🟠 High~~ done     | M      | 4     |
| TD-102 | ✅ Landmarks route to `placeLandmark`; picking one no longer addresses whichever zone shares its id            | ~~🟠 High~~ done     | M      | 4     |
| TD-103 | ✅ "Posiziona luogo" was enabled from a tree-wide count while listing only the current map — a dead click      | ~~🟠 High~~ done     | S      | 4     |
| TD-104 | ✅ A zone has no edit surface: not renamable anywhere, and "Modifica area" is stranded in the right-click menu | ~~🟡 Medium~~ done   | M      | 4     |
| TD-105 | ✅ 48 `revalidatePath` calls name a route structure that does not exist — they work only as a refresh trigger  | ~~🟢 Low~~ done      | M      | 4     |
| TD-106 | ✅ A standing lint warning: the error boundary's "Vai alla home" leaves the page with a full document load     | ~~🟢 Low~~ done      | S      | 4     |
| TD-107 | ✅ "Vai alla home" in the map error boundary keeps the reader's locale                                         | ~~🟢 Low~~ done      | S      | 4     |
| TD-108 | ✅ A landmark created in this session had no numeric id, and `PlacePopover` converted it as though it did      | ~~🟡 Medium~~ done   | S      | 4     |
| TD-109 | ✅ The landmark popover's entity list has an e2e now — seen red on TD-108's bug before being trusted           | ~~🟢 Low~~ done      | S      | 4     |
| TD-110 | ✅ "Too many re-renders" was TD-108's `NaN` reaching Headless UI's `Listbox` — attributed, fixed by TD-108     | ~~🟡 Medium~~ done   | S      | 4     |
| TD-111 | ✅ A late POI load no longer overwrites a place just added, moved or deleted on the map                        | ~~🟡 Medium~~ done   | M      | 4     |
| TD-112 | ✅ `tailwind.config.ts` is never loaded — shimmer, blues and the forms plugin are missing                      | ~~🟡 Medium~~ done   | S      | 4     |
| TD-113 | ✅ Admin list pages show nothing on a phone — `hidden md:table` with no fallback                               | ~~🟠 High~~ done     | M      | 4     |
| TD-114 | ✅ Pages are wider than a phone: fixed 900px form, non-wrapping list header, overflowing icon nav              | ~~🟠 High~~ done     | M      | 4     |
| TD-115 | ✅ Dark mode is half there: map components follow the OS setting, the rest of the app does not                 | ~~🟡 Medium~~ done   | S      | 4     |
| TD-116 | ✅ Two page-title styles — `PageTitle` (Lusitana) vs `EntityForm`'s bold Inter heading                         | ~~🟢 Low~~ done      | S      | 4     |
| TD-117 | ✅ Two button components with different primary colours, plus eleven files of hand-rolled buttons              | ~~🟢 Low~~ done      | M      | 4     |
| TD-118 | ✅ Public and admin lists of one domain look unrelated; admin rows are dominated by buttons                    | ~~🟢 Low~~ done      | M      | 4     |
| TD-119 | ✅ `/world` is a dead end once the world exists — no link to the map                                           | ~~🟢 Low~~ done      | S      | 4     |
| TD-120 | ✅ Form layout: all-caps labels, short description boxes, "Reset Filtri" in the Italian UI                     | ~~🟢 Low~~ done      | S      | 4     |
| TD-121 | ✅ The world map opens with the image at about half the canvas — seen once                                     | ~~🟢 Low~~ done      | S      | 4     |
| TD-122 | ✅ Create and update actions validate their input, then write the unvalidated copy                             | ~~🟠 High~~ done     | M      | 4     |
| TD-123 | ✅ `MapPOIPanel` still has 18 hardcoded English strings, including the confirm before deleting every landmark  | ~~🟠 High~~ done     | S      | 4     |
| TD-124 | ✅ Server-written error messages reach the Italian UI in English                                               | ~~🟡 Medium~~ done   | M      | 4     |
| TD-125 | ✅ The four reorder actions accept duplicate ids, and a failed reorder says "Delete failed"                    | ~~🟡 Medium~~ done   | S      | 4     |
| TD-126 | ✅ Campaign forms stay on "saving" if a save throws, and most actions don't wrap database errors               | ~~🟡 Medium~~ done   | S      | 4     |
| TD-127 | ✅ `WorldMap.tsx` is 1,329 lines and handles eight concerns                                                    | ~~🟡 Medium~~ done   | L      | 4     |
| TD-128 | ✅ `WorldMap`'s GeoJSON import skips the schema that `MapMain`'s import uses                                   | ~~🟢 Low~~ done      | S      | 4     |
| TD-129 | ✅ Map place and POI schemas restate field rules instead of using `zoneMeta`                                   | ~~🟢 Low~~ done      | S      | 4     |
| TD-130 | ✅ Validator helpers copied into five files                                                                    | ~~🟢 Low~~ done      | S      | 4     |
| TD-131 | ✅ Unused vendored map utilities still include Earth-geometry maths (ask before deleting)                      | ~~🟢 Low~~ done      | S      | 4     |
| TD-132 | ✅ Leftover inline styles and Italian comments                                                                 | ~~🟢 Low~~ done      | S      | 4     |
| TD-134 | ✅ Filter chips don't expose their pressed state                                                               | ~~🟡 Medium~~ done   | S      | 4     |
| TD-135 | ✅ Result counts change without being announced                                                                | ~~🟡 Medium~~ done   | S      | 4     |
| TD-136 | ✅ Admin row buttons all announce as "Modifica" / "Elimina"                                                    | ~~🟡 Medium~~ done   | S      | 4     |
| TD-137 | ✅ No `nav` landmark around the sidebar                                                                        | ~~🟢 Low~~ done      | S      | 4     |
| TD-138 | ✅ The overview skips from `h1` to `h3`                                                                        | ~~🟢 Low~~ done      | S      | 4     |
| TD-139 | ✅ Pagination doesn't mark the current page                                                                    | ~~🟢 Low~~ done      | S      | 4     |
| TD-140 | ✅ Delete wording differs between a place's trigger and its confirmation, and deleting a landmark asks nothing | ~~🟡 Medium~~ done   | S      | 4     |
| TD-141 | ✅ English words left in Italian copy beyond TD-120                                                            | ~~🟢 Low~~ done      | S      | 4     |
| TD-142 | ✅ Title Case in Italian form titles and buttons                                                               | ~~🟢 Low~~ done      | S      | 4     |
| TD-143 | ✅ NPCs are called "PNG" on the card and "Personaggi conosciuti" on the page it opens                          | ~~🟢 Low~~ done      | S      | 4     |
| TD-144 | ✅ `loot.checkOff.label` means different things in it and en                                                   | ~~🟢 Low~~ done      | S      | 4     |
| TD-145 | ✅ Shared error messages don't say what to do next                                                             | ~~🟢 Low~~ done      | S      | 4     |
| TD-146 | ✅ The "Collega personaggio" dialog's two selects have no accessible label, and hardcode "NPC"/"Deity"         | ~~🟡 Medium~~ done   | S      | 4     |
| TD-147 | ✅ Deleting a landmark somebody is assigned to fails on the foreign key                                        | ~~🟠 High~~ done     | S      | 4     |
| TD-148 | ✅ `pnpm typecheck` fails after an E2E run on a half-written dev type                                          | ~~🟡 Medium~~ done   | S      | 4     |
| TD-149 | ✅ Typing a position into the place form moves no marker (SPEC-025 §5.2)                                       | ~~🟡 Medium~~ done   | M      | 4     |
| TD-150 | ✅ The map panel's kind select shows raw ids (`region`, `poi`) in both locales                                 | ~~🟢 Low~~ done      | S      | 4     |
| TD-151 | ✅ `map-move-between-maps.spec.ts` counts the previous map's markers on a fresh database                       | ~~🟡 Medium~~ done   | S      | 4     |
| TD-152 | ✅ The map specs right-click a still-moving map; one reloads before the drag saves                             | ~~🟡 Medium~~ done   | S      | 4     |
| TD-153 | ✅ The map pans ~380px down and back on its own for ~500ms on load                                             | ~~🟢 Low~~ done      | S      | 4     |
| TD-154 | ✅ The seed ships Italian rulebook prose for eight SRD records                                                 | ~~🟠 High~~ done     | S      | 5     |
| TD-155 | ✅ Four text colours fail WCAG AA contrast, found by Storybook's axe gate                                      | ~~🟡 Medium~~ done   | S      | 5     |
| TD-156 | ✅ 171 UI components have no story yet                                                                         | ~~🟢 Low~~ done      | S      | 5     |
| TD-157 | ✅ Card values (`ItemMeta`) fail contrast on the dark card                                                     | ~~🟢 Low~~ done      | S      | 5     |
| TD-158 | ✅ Inline feature lists break heading order in edit forms                                                      | ~~🟢 Low~~ done      | S      | 5     |
| TD-159 | ✅ The NPC link in a scene's creature row has an accessible name without its visible text                      | ~~🟢 Low~~ done      | S      | 5     |
| TD-160 | ✅ `daggerheart-classes.spec.ts` runs past the default 30 s E2E budget                                         | ~~🟡 Medium~~ done   | S      | 5     |
| TD-168 | ✅ A scene's rows overflow a phone-width screen                                                                | ~~🟢 Low~~ done      | S      | 5     |
| TD-171 | ✅ `sortFields` from the URL is trusted: a player sorts by hidden data, bad JSON crashes a list                | ~~🔴 Critical~~ done | S      | 5     |
| TD-172 | ✅ A Server Action POST lets a player render any DM-only page                                                  | ~~🔴 Critical~~ done | S      | 5     |
| TD-173 | ✅ Place titles become HTML in the map's Leaflet tooltips                                                      | ~~🔴 Critical~~ done | S      | 5     |
| TD-174 | ✅ The import's zip-bomb caps run after each entry is fully inflated                                           | ~~🔴 Critical~~ done | M      | 5     |
| TD-177 | ✅ Deleting a place leaves its child areas' footprints behind                                                  | ~~🟠 High~~ done     | S      | 5     |
| TD-179 | ✅ EntityForm has no pending state and no catch                                                                | ~~🟠 High~~ done     | S      | 5     |
| TD-175 | ✅ Setting import is a Server Action, so any archive over 1 MB fails                                           | ~~🟠 High~~ done     | M      | 5     |
| TD-176 | ✅ Importing into an empty install can leave the world unreachable                                             | ~~🟠 High~~ done     | S      | 5     |
| TD-178 | ✅ Dragging a landmark skips the sibling-area placement check                                                  | ~~🟡 Medium~~ done   | S      | 5     |
| TD-180 | ✅ New inline rows take position `length + 1`, which collides after a delete                                   | ~~🟡 Medium~~ done   | M      | 5     |
| TD-181 | ✅ A password reset does not end the account's existing sessions                                               | ~~🟡 Medium~~ done   | S      | 5     |
| TD-182 | ✅ Login timing reveals which emails have accounts                                                             | ~~🟡 Medium~~ done   | S      | 5     |
| TD-183 | ✅ The cross-search total is capped at 30 but shown as the full count                                          | ~~🟢 Low~~ done      | S      | 5     |
| TD-184 | ✅ Column sort arrows show filter state, and SortableHeader duplicates useFilterController                     | ~~🟢 Low~~ done      | S      | 5     |
| TD-185 | ✅ NPC and deity `assignLocation` are identical 103-line files                                                 | ~~🟢 Low~~ done      | S      | 5     |
| TD-186 | ✅ Dead client-side list helpers in `app/lib/utils`                                                            | ~~🟢 Low~~ done      | S      | 5     |
| TD-187 | ✅ Three dependencies nothing imports                                                                          | ~~🟢 Low~~ done      | S      | 5     |
| TD-188 | ✅ Map images are served with no Cache-Control                                                                 | ~~🟢 Low~~ done      | S      | 5     |
| TD-190 | ✅ A NUL byte in a list's search or string filter likely fails the query                                       | ~~🟢 Low~~ done      | S      | 5     |
| TD-191 | ✅ `player-map.spec.ts` fails on a local database holding earlier runs' landmarks                              | ~~🟢 Low~~ done      | S      | 5     |
| TD-189 | ✅ A hand-written list URL still crashes a list page or an export, for players too                             | ~~🟢 Low~~ done      | S      | 5     |
| TD-170 | ✅ The Lighthouse TTFB budget is Lighthouse's pass line, not the CI baseline                                   | ~~🟢 Low~~ done      | S      | 5     |
| TD-169 | ✅ Two filter and attach selects are still the browser's                                                       | ~~🟢 Low~~ done      | M      | 5     |
| TD-167 | ✅ The landmark panel has unnamed selects and a faint empty state                                              | ~~🟢 Low~~ done      | S      | 5     |
| TD-166 | ✅ The map's context menu is a `menu` of buttons, with a faint heading                                         | ~~🟢 Low~~ done      | S      | 5     |
| TD-165 | ✅ The vendored map starter components fail four axe rules                                                     | ~~🟢 Low~~ done      | M      | 5     |
| TD-164 | ✅ The map error screen's "Riprova" button fails contrast                                                      | ~~🟢 Low~~ done      | S      | 5     |
| TD-163 | ✅ The destructive removal choice fails contrast when selected                                                 | ~~🟢 Low~~ done      | S      | 5     |
| TD-162 | ✅ A place's entity list repeats each name as image alt text                                                   | ~~🟢 Low~~ done      | S      | 5     |
| TD-161 | ✅ The map upload dialog has no accessible name                                                                | ~~🟢 Low~~ done      | S      | 5     |

---

## The 2026-09 sweep — TD-78 through TD-146

Fifty write-ups moved here on 2026-09-22, in the order they stood in the register.
They cover SPEC-016/017's map work, the September quality and accessibility sweep,
and the copy pass — everything found while building Phase 4 and closed before it.

### TD-78 ✅ The NPC admin list lost its Fazione column filter when the field went table-backed — **DONE (2026-09-11)**

**Severity:** 🟢 Low · **Effort:** M · **Found:** 2026-08-10, while building [SPEC-006](./specs/006-factions.md) T7

Before SPEC-006, `npcMeta.faction` was a static option list, and the NPC admin
list's Fazione column got a working filter dropdown for free from
`SortableHeader`'s built-in mechanism (`fieldMeta[fieldKey].options`). T7
switched the field to `optionTable: "faction"` — rows in a table, not a static
list — and `SortableHeader` has no equivalent for that: it reads
`PageMeta.options` directly, which a table-backed field never declares. The
column degrades to sort-only rather than throwing (`isFiltrable: false`,
correct defensive behaviour), but that is a real capability the DM had before
this spec and does not have after it: filtering NPCs by faction from the admin
list header no longer works.

**Shipped (2026-09-11) — an S, not the M it was filed as: the premise was wrong.**
This was not `LocationFilterControl`'s shape. That picker cascades and fetches
client-side; faction is one flat list, and `EntityList` was already resolving
it once per request (`fetchFieldOptions("faction")`, SPEC-006 §7 decision 10)
for the cells and the edit form — the header just never received it.
`SortableHeader` now takes the same `optionBundle` and resolves a filter's
options in the order `resolveFieldValue` and `InputComponent` already use
(`optionTable` from the bundle, else static `options`), and the column's
`isFiltrable: false` is gone from `listConfig`. The query side needed nothing:
`faction` was always in the NPC page's `pagesConfig`, so `?faction=<id>`
narrowed through `getQuery` all along. No "no faction" filter option — `getQuery`
has no `IS NULL` equality and nobody asked. Covered by `SortableHeader.test.tsx`
and `EntityList.test.tsx` (both red without the fix) and `e2e/npc-list.spec.ts`.

**Reach:** only `npc.faction` is both table-backed and a list column. The other
`optionTable` fields — SPEC-013's scene, scene-creature and loot fields
(`zone`, `npc`, `magicitems`, `treasure`) — sit outside the list pages
(ADR-0011) and have no header. A future table-backed column gets the filter by
declaring `optionTable`, as long as `EntityList` puts its table in the bundle —
that resolution is still NPC-only.

**Same shape as SPEC-008's "Location" column**, which needed its own bespoke
`LocationFilterControl` for exactly this reason — a dynamic, async-resolved
list `SortableHeader`'s static shape can't express. A real fix here is that
same size of work: a `FactionFilterControl` (or a generalisation of
`LocationFilterControl`) fed by `fetchFieldOptions("faction")`.

**Not filed as a blocker.** Nothing in SPEC-006's user stories asked for
faction filtering on the admin list, and building it without being asked is
exactly what SPEC-006 §3 and its own §9 open question 2 warn against. Pick
this up if the DM asks for it back, not before.

### TD-79 ✅ The unpositioned-places count doesn't distinguish "blocked on the parent's map" from any other cause — **DONE (2026-09-17)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-08-10, [SPEC-007](./specs/007-placement-backlog.md) T2 — filed 2026-08-17 during the Phase 3 closure audit, since it had only ever been recorded as prose in `ROADMAP.md`, with no number of its own

`countUnpositionedPlaces` (`app/lib/data/maps/countUnpositionedPlaces.ts`) reports
one tree-wide number: every place with `lat: null` and a non-null `parentId`
— plus, since SPEC-017 T7 (2026-09-05), every landmark with `lat: null`, which
does not change anything this item argues. A
place whose own parent has no map yet — so it structurally cannot be
positioned until the DM uploads a map one level up — counts identically to a
place whose parent already has a map and simply hasn't been drawn on it yet.
The two situations have different fixes (upload a map vs. draw a pin), and
the count cannot tell the DM which one they're looking at.

**Re-scoped 2026-08-18 — and the alarming version of this entry was wrong.**

An earlier draft of this note argued that removing the header count would strand
places whose parent has no map: nothing would list them, because the
"Posiziona luogo" dropdown can only offer the children of the map currently open.
**The DM refuted it, and checking the code confirms the refutation.** A place can
only be created by right-clicking a map — `createPlace`'s only callers are
`WorldMap` and `MapPOIPanel`, there is no admin CRUD for places, and there is no
seed — and a place with no `mapImage` is not navigable
(`useNavigableChildren.ts:228`), so there is no map to right-click _inside_ a
mapless place. A map also cannot be removed once uploaded: `updateZoneMap` only
ever writes a non-empty `mapImage`, never null. **So a child of a mapless parent
is not reachable through today's UI, and the category this item was created to
distinguish is currently empty.**

Recorded at this length because the mistake is instructive and this register has
made it before (SPEC-007 §0 documents two consecutive drafts that reasoned from a
spec's description of the data instead of the data): **the reasoning was sound
and the premise was never checked.**

**What the DM asked for instead, and it is the whole of it:** the count belongs
next to the "Posiziona luogo" entry in the right-click menu — how many places
are still waiting, shown at the exact moment the DM can act on it — and nowhere
else. That is a line of TD-85's work, not a separate item.

**Keep this entry open anyway, narrowed to a guard.** The empty category stops
being empty the moment anything lets a map be deleted or a place be created away
from a map — both plausible (the map options menu already offers "replace", and
an admin list for places would be a natural addition). If either ships, the
distinction this item is about becomes real and invisible at the same time.
Whoever builds one should read this first.

**Why this is Low, not Medium.** `MapUploadControl` (SPEC-007 T1) already
surfaces the fix in practice: the moment the DM reaches the mapless parent,
the upload control is right there. The gap is in the report's wording, not
in the workflow — the number is honest, just less specific than it could be.

**The fix, sketched in SPEC-007 §10 T2's own note:** split the count (or add
a second one) that distinguishes "blocked on an ancestor's missing map" from
"map exists, not yet drawn." Doing this precisely means walking each
unpositioned place's `parentId` chain to check whether any ancestor also
lacks a map — not a single-query `WHERE` clause — so it is a real, if small,
piece of work, not a one-line change.

**Resolution:** took the "(or add a second one)" branch rather than
reshaping `countUnpositionedPlaces`'s existing, already-tested return —
`app/lib/data/maps/countBlockedUnpositionedPlaces.ts` is a new function that
counts the same two tables restricted to `parent.mapImage: null` (zones) /
`zone.mapImage: null` (landmarks), one join-based query per table rather
than a chain walk: a place's own parent is the only level that can block it
(SPEC-007 T2's original test description agrees — "reported as blocked on
the parent, not on itself"), so there is no deeper chain to walk in
practice. `geography/page.tsx` fetches both counts and threads the new one
through `GeographyExplorer` → `WorldMap` as an optional prop
(`blockedUnpositionedCount`, defaulting to 0) so every existing test call
site keeps working unchanged. `messages/{it,en}.json`'s
`geography.unpositionedCount` gained a second `plural` block that appends a
"(N blocked on a parent's map)" clause only when the new count is above
zero — verified directly against `next-intl`'s real formatter in
`app/ui/geography/unpositionedCountMessage.test.ts`, since `WorldMap`'s own
tests mock `next-intl` down to the key. **Re-verified before writing any of
this that the guarded category is still empty in practice** (`createPlace`'s
only callers are still `WorldMap` and `MapPOIPanel`; `updateZoneMap` still
rejects an empty `mapImage`) — so `blockedUnpositionedCount` reads 0 in the
running app today, same as before this change, and the DM will see nothing
different until a future feature makes the category reachable. Left as-is:
no UI decision was made about _how_ to present a non-zero blocked count
beyond the parenthetical, since that's still hypothetical; whoever ships the
feature that makes it real should re-read this entry and `SPEC-007 §10`
first, per the guard note above.

### TD-82 ✅ The place in view has no URL of its own — navigating the tree never changes the address bar — **DONE (2026-09-10)**

**Severity:** 🟡 Medium · **Effort:** S · **Found:** 2026-08-17, requested by the DM

`/dashboard/geography` renders whichever place sits on top of
`GeographyExplorer`'s in-memory stack. Descending into a child pushes, "up"
pops, and **the URL is identical throughout** — so a specific map cannot be
linked, bookmarked, reopened after a refresh, or reached with the browser's
back button.

**Half of this already exists and is easy to miss.** `geography/page.tsx`
already accepts `?place=<id>` and calls `fetchPlaceAncestryChain` to seed the
stack with that place's full root-to-place trail (SPEC-011 T4, built for
cross-entity place search). The read path is done, tested, and already handles
a missing, non-numeric, or dangling id by falling back to the root. **What is
missing is only the write half:** `handleDescend`/`handleAscend` never tell the
router where they went.

**The fix, in shape:** on descend and ascend, `router.replace` the same page
with `?place=<current.id>` (`replace`, not `push`, unless we decide each hop
should be its own history entry — see below). Nothing else has to change: a
reload of that URL rebuilds the identical stack through the path that already
works.

**Deliberately not `/dashboard/geography/01`,** which is how the request was
phrased. A path segment means a new dynamic route and a second copy of the
page's data loading, for no behaviour the query param does not already give
us — and the id in the URL would be the database id either way, not a stable
human-facing number. If the DM wants pretty, memorable per-map URLs (slugs
rather than ids), that is a genuine feature and needs a spec under
`docs/specs/`, not this entry.

**Decide while implementing:** whether the browser back button should walk the
tree hop by hop (`push`) or leave the map entirely (`replace`). `push` is
probably what the DM means by "poter navigare", but it makes back and the "up"
button do subtly different things — back retraces _history_, up climbs the
_tree_, and after a search-result deep link those two are not the same path.

**Shipped (2026-09-10) — `replace`, by the DM's choice.** Back leaves the map rather than walking it; "up" is the only way to climb the tree, so history and tree never have to agree. `GeographyExplorer` syncs the URL from the top of its stack in one effect, with `window.history.replaceState` — which Next 16 integrates with its router without a server round trip — rather than `router.replace`, which would refetch the page's server component, and its three queries, on every hop. The root carries no param, which also clears a garbage or dangling `?place=` the page fell back from. Covered by six unit tests in `GeographyExplorer.test.tsx` (five seen red without the effect; the sixth guards a deep link's param against being overwritten, so it passes either way) and by `e2e/map-place-url.spec.ts`, which descends, reloads onto the same map, climbs back, and asserts that back leaves the map — the assertion that tells `replace` from `push`.

**`push` was weighed and rejected** (recorded in `CLAUDE.md`'s decisions). It needs the stack rebuilt from the URL on `popstate`, including places no longer in it — back after "up", forward after back — and `fetchPlaceAncestryChain` is server-only, so it would mean a new read-side Server Action or a cache of popped entries. Revisit only if the DM asks for back to retrace hops, and then as a spec.

### TD-97 ✅ `MagicItemType`'s nine members are still Italian identifiers — a TD-33 miss — **DONE (2026-09-17)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-08-18, while writing SPEC-013 T3's `TreasureCategory`

`app/lib/definitions/enums/magicitem/MagicItemType.ts` — `Anello`, `Armatura`,
`Arma`, `Bacchetta`, `Bastone`, `OggettoMeraviglioso`, `Pergamena`, `Pozione`,
`Verga` — is Italian identifiers in the code layer, which `CLAUDE.md`'s
language conventions say is a genuine TD-33 miss, not an exception. Not a new
finding in the sense of unnoticed: T3's `TreasureCategory` was deliberately
built to copy this file's _structural_ pattern (enum + numeric options array)
while using English members, precisely to avoid extending the miss.

**Resolution:** renamed the nine members to English —
`Ring`, `Armor`, `Weapon`, `Wand`, `Staff`, `WondrousItem`, `Scroll`, `Potion`,
`Rod` — matching `TreasureCategory`'s exact naming shape (member name equals
its string value, no space in `WondrousItem`). Checked first whether the
stored values would change: `magicitems.type` is a Prisma `Int` (`@map("tipo")`),
populated from the numeric `value` in
`app/lib/config/magicitem/item-types.ts`, never from this enum's string —
`MagicItemType` is a code-layer tag only, not a catalogue key and not
persisted, so this is a pure rename with no `@map`, no migration and no data
risk. `item-types.ts` (the only other consumer) and a stale comment in
`TreasureCategory.ts` were updated to match. `pnpm typecheck`, `pnpm lint` and
the full `pnpm test` (2109/2109) all pass unchanged.

### TD-98 ✅ `.prettierignore` doesn't exclude `.claude/`, so `format:check`/`--write` reach other sessions' worktrees — **DONE (2026-09-11)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-08-18, running several worktree agents in parallel

`.claude/worktrees/**` holds other agents' in-progress git worktrees while
they're mid-task. `.prettierignore` lists `node_modules`, `.next`, `generated`,
`coverage`, `public`, `playwright-report`, the lockfiles and `next-env.d.ts` —
not `.claude/`. `pnpm format:check` scanning the whole repo therefore walks
into other worktrees and reports their files; harmless for a read-only check,
but `prettier --write .` run from the repo root would edit another session's
working tree out from under it.

**The fix:** add `.claude/` to `.prettierignore`, and check whether
`tailwind.config.ts`'s content glob and ESLint's ignore list have the same gap
— found while debugging TD-85/96's CI failures, where several worktrees were
live at once.

**What shipped.** `.claude/` is in `.prettierignore`, with a comment saying
why. The audit the fix asked for, checked rather than read off the configs:

| tool     | reaches `.claude/`? | why                                                                                             |
| -------- | ------------------- | ----------------------------------------------------------------------------------------------- |
| Prettier | **did** — now fixed | `getFileInfo` returned `ignored: false` for a file under `.claude/worktrees/`                   |
| ESLint   | no                  | `eslint.config.mjs` already ignores `.claude/**`, with a comment                                |
| Vitest   | no                  | `vitest.config.ts` already excludes `**/.claude/**`, with a comment                             |
| Tailwind | no                  | its `content` globs are anchored at `./app`, `./pages`, `./components`                          |
| tsc      | no                  | `tsc --listFilesOnly` lists 0 files there: TypeScript's `**` skips directories named with a `.` |

`prettierignore.test.ts` asks Prettier's own `getFileInfo` whether a worktree
path is ignored (and that `app/` still is not); it was red before the line was
added. `.claude/launch.json`, the one tracked file under `.claude/`, is now
outside Prettier's reach too — as it already was outside ESLint's.

### TD-99 ✅ A fresh worktree's `pnpm install` postinstall (`prisma generate`) fails for lack of `DATABASE_URL` — **DONE (2026-09-17)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-08-18/19, across every worktree agent this session

`pnpm install --frozen-lockfile` in a freshly created git worktree has no
`.env`, and `prisma generate`'s postinstall wants a `DATABASE_URL` to read
even though generation itself needs no live database connection. Every
worktree agent this session hit this and worked around it by generating once
against `.env.example`'s placeholder connection string, undocumented, ad hoc,
independently discovered each time.

**Resolution:** not the same mechanism as TD-75. `app/lib/config/env.ts`
(TD-75's culprit) is app code — `prisma generate` never imports it. The actual
cause is `prisma.config.ts` itself: it built its `datasource.url` with
`prisma/config`'s `env("DATABASE_URL")` helper, which throws
`PrismaConfigEnvError` the moment the CLI _loads_ the config file, before any
command runs — reproduced with `env -u DATABASE_URL pnpm exec prisma generate`
→ `Failed to load config file ... Cannot resolve environment variable:
DATABASE_URL`. Fixed in shape: `prisma.config.ts` now reads
`process.env.DATABASE_URL` directly and falls back to the same placeholder
connection string `vitest.config.ts`/CI already use for TD-75
(`postgresql://admin:postgres@localhost:5432/placeholder`) when it's unset.
`prisma generate` needs no live connection so the placeholder is enough; a
command that does need the database (`migrate`, `db push`, `db seed`,
`studio`) still fails on a genuinely missing `DATABASE_URL` — now with a
normal Postgres connection/auth error instead of a config-load error, verified
with `pnpm exec prisma migrate status`. Verified `env -u DATABASE_URL pnpm
install --frozen-lockfile` succeeds end to end with no `.env` present. No
`docs/TESTING.md` workaround note needed since the bug is fixed rather than
documented.

### TD-100 ✅ The map context menu can die to the init tail on slow environments; `map.spec` raced it and lost on CI — **DONE (2026-08-31)**

**Severity:** 🟡 Medium · **Effort:** M · **Found:** 2026-08-21, from a docs-only PR (#215) failing e2e twice on the same test

`map.spec.ts`'s "clicking the visible Close button closes the desktop POI
panel" failed on CI twice in a row (runs of 2026-08-20, PR #215 — a PR that
touches only two markdown files) while the identical code was green on main
and green locally across the full suite, `--repeat-each` isolation, 6×/20×
CPU throttling, and 500ms emulated network latency. The Playwright trace and
error context from CI show two distinct signatures, both of them the test
racing the map's initialisation window:

- **First attempt:** the right-click opened the menu, the "Aggiungi luogo"
  button resolved, then detached from the DOM once (~100–200ms after opening,
  the same offset TD-90's/#208's cascade note records) and never returned —
  the menu closed and the test never right-clicks again.
- **Both retries:** the right-click completed but the menu never appeared at
  all within 30s — consistent with the click landing before Leaflet's
  `contextmenu` handler was attached, since `.leaflet-container` being
  visible (all the `beforeEach` waits for) is not "the map is ready".

**What was ruled out, with evidence:** the six mount-time server-action POSTs
to `/dashboard/geography` (one per data-fetching hook) carry ~68-byte
responses on CI and 843 bytes locally — return values only, no RSC re-render
payload, so they cannot remount anything (Next 16's server-actions guide
confirms an action that neither revalidates nor touches cookies does not
re-render). The #208 framing fix (`{ animate: false }` inside
`runWithoutClosing`, both the interim `setView` and the image-load re-fit) is
intact and covers what it says it covers.

**The suspected closer for the first signature** is the deferred
`map.invalidateSize()` in `LeafletMap.tsx` (~line 123, rAF + 100ms after map
creation): if the container's size changed in that window (late layout/font
settle — CI-plausible, local-implausible), `invalidateSize` fires `moveend`,
and `setMaxBounds`'s `panInsideMaxBounds` hook — attached by the interim
framing — pans on `moveend`, and _that_ pan fires the `movestart` that
closes the menu. Same cascade #208 documented, different trigger, and this
one runs outside any `runWithoutClosing`. Unproven: the interleaving did not
reproduce locally under any throttle tried.

**Interim measure, shipped with this entry:** `map.spec.ts` now opens the
context menu through a retrying helper (`openContextMenu`) — right-click
until the menu is visible, as a real DM would — instead of right-clicking
exactly once and waiting 30s. This unhostages CI without masking a
persistent regression (if the menu keeps dying, the retry exhausts and the
test still fails), but it deliberately does not fix the app.

**That interim was too narrow, and CI proved it on 2026-08-27** (run
33113909995, PR #230 — again a PR that changes nothing this test touches).
`openContextMenu` returned as soon as the menu was _visible_, which leaves
the window between "visible" and "the item is clicked" unguarded — and the
second signature above landed squarely in it: the menu opened, "Aggiungi
luogo" resolved, then went unstable and detached mid-click, three attempts
running. Retrying the open cannot recover from that, because by then the
helper has already returned. The helper has therefore moved to
`e2e/helpers/mapContextMenu.ts` and gained `chooseFromContextMenu`, which
retries the right-click _and_ the click on the entry as one unit; all six map
specs plus `a11y.spec.ts` go through it, where before only `map.spec.ts` had
any retry at all and the other nine right-click sites had none. Still an
interim, and still not a fix to the app.

**Decided and shipped (2026-08-31): the menu closes on `dragstart` and
`zoomstart`, never on `movestart`.** Of the two options this entry left open,
the user-intent one was taken; neutralising the deferred `invalidateSize` was
not, because it only removes the trigger this entry happened to find, and the
next programmatic move would reopen the same class. `useMapContextMenu` now
attaches one handler to those two events instead of to `movestart`.

**Why those two events are the right line, verified against Leaflet's own
source** (`node_modules/leaflet/dist/leaflet-src.js`) rather than assumed:

- Map-level `dragstart` is fired from `Map.Drag._onDragStart` alone — a real
  pointer drag, mouse or touch. No app call produces it. So every
  programmatic pan, including this entry's `invalidateSize` → `moveend` →
  `panInsideMaxBounds` cascade, is now invisible to the menu, and so is any
  future one.
- `zoomstart` is fired from `Map._moveStart(zoomChanged)`, which runs for the
  DM's wheel/pinch/`+`/`-` **and** for a programmatic `setView`/`fitBounds`
  that changes the zoom. It cannot tell them apart on its own, so
  `runWithoutClosing` stays exactly as load-bearing as before — it is what
  marks `WorldMap`'s two camera moves as the app's.

**`animate: false` on those two moves is still load-bearing, for a new
reason,** and the comments in `WorldMap.tsx` that gave the old one were
corrected with this change: `_tryAnimatedZoom` defers an animated zoom's
`_moveStart` into a `requestAnimFrame`, so an animated re-fit would fire its
`zoomstart` _after_ `runWithoutClosing`'s synchronous window had closed. The
old comments explained the flag in terms of the deferred `moveend` and the
max-bounds pan; that cascade still happens, the menu just no longer listens
to it.

**One behaviour narrowed, knowingly:** Leaflet's keyboard pan (arrow keys →
`map.panBy`) fires neither event, so it now leaves the menu open where it
used to close it. Its zoom keys still close it, as does a click anywhere on
the map or Escape. Recorded in the handler's comment; if it ever bites, the
fix is an explicit key handler, not a return to `movestart`.

**Tests.** `useMapContextMenu.test.ts` gained the regression this turns on —
a bare `movestart`, wrapped or not, leaves the menu open — plus one test per
user-intent event; the `runWithoutClosing` pair now drives `zoomstart`, which
is the event they actually guard. Those run against a fake map, so
`map.spec.ts` covers the half only a browser can: a real mouse drag closes
the menu.

**The e2e retry helpers stay.** `e2e/helpers/mapContextMenu.ts` answers two
signatures and this fixes one of them — a right-click that lands before
Leaflet has attached its `contextmenu` handler still opens nothing, and only
clicking again can help that. Its header now says which half is fixed in the
app and why the retries remain.

The DM-facing claim this preserves: a menu the DM opened stays open until the
DM closes it or acts on it.

### TD-103 ✅ "Posiziona luogo" is enabled from a tree-wide count but lists only the current map's children — **DONE (2026-08-30)**

**Severity:** 🟠 High · **Effort:** S · **Found:** 2026-08-30, by the DM using the app while TD-102 was open — "clicco e non succede nulla"

`MapContextMenu`'s entry was `disabled={unpositionedCount === 0}`, and
`countUnpositionedPlaces` counts every `zone` with `lat: null` **in the whole
tree**. Its dropdown, meanwhile, was filled from `unplacedPlaces` —
`useUnplacedChildren(parentId)`, the direct children of the map currently
open. So on any map whose own children are all placed, the entry rendered
enabled, the click toggled `isPositionListOpen`, and
`isPositionListOpen && unplacedPlaces.length > 0` rendered nothing. A control
that looks available and does nothing at all.

Live on the DM's own database while this was found: 41 unpositioned zones
tree-wide, so the entry was enabled on **every** map, and useful on the two
that actually had unplaced children.

**Neither half was wrong on its own.** SPEC-007 §5 says outright that the
count is "a tree-wide read, not a per-parent one" and that
`useUnplacedChildren` "answers which children of _this_ place lack
coordinates and stays as it is" — two numbers for two surfaces, deliberately.
The header label that consumed the tree-wide one was withdrawn on 2026-08-18
("a number with no action attached to it is noise"), and the same
conversation gave positioning its own right-click entry (TD-85). That is
where the count got wired to `disabled`: an awareness figure asked to answer
a reachability question.

**Fix:** the entry is enabled from the list it will actually show. The
tree-wide number still reaches the menu, but only as `positionPlaceSublabel`'s
already-rendered text — information about the campaign, never a claim about
this map — so `MapContextMenu` no longer takes `unpositionedCount` at all.

**Why the tests did not catch it:** every case in
`MapContextMenu.test.tsx` paired `unplacedPlaces: []` with
`unpositionedCount: 0` and a populated list with `unpositionedCount: 2`. The
suite encoded the assumption that the two agree, so the one state that
matters — non-zero count, empty list — was never rendered. It has its own
test now.

**Interim, and labelled as such.** The DM's own reading of this is that the
unplaced pool should not be per-map at all: there is no way to move a place
from one map to another, so a place parked under the wrong parent is stuck
there. That is re-parenting, cycle refusal and ADR-0010's entity invariant —
recorded in [`ROADMAP.md`](./ROADMAP.md) as spec work. This item only stops
the control from lying; it does not decide what the pool should contain.

> **The interim ended on 2026-09-09** with
> [SPEC-017](./specs/017-one-unplaced-pool.md): the pool is one list across
> every map, so the entry's enabled state and its contents finally answer the
> same question about the same set — bar a map's own ancestors, left out
> because placing one there would break the tree (T5/T9). The tree-wide number
> in the sublabel keeps the framing this item chose for it: information about
> the campaign, never a claim about this map. The fix here stands unchanged;
> what changed is that the two numbers now describe one pool.

### TD-104 ✅ A zone has no edit surface: not renamable anywhere, and "Modifica area" is stranded in the right-click menu — **DONE (2026-08-30)**

**Severity:** 🟡 Medium · **Effort:** M · **Found:** 2026-08-30, by the DM clicking a zone with a sub-map and looking for "Modifica area" where the other actions are

Left-clicking a navigable child opens `PlacePopover`, which offers exactly
four things: attach an entity, "Sposta nei luoghi non posizionati" (SPEC-016
T5), "Rimuovi definitivamente" (T6), and "Apri mappa". **No edit of any
kind.** A landmark, by contrast, has "Modifica" from the same popover (T7).
Editing a zone's area lives only in the map's right-click menu, reached by
right-clicking inside the area rather than by clicking the place — which is
where the DM looked and did not find it.

**And the gap is wider than the missing entry.** Grepping every writer of
`zone` turns up `createPlace`, `createRootPlace`, `updateZoneMap`,
`updateZoneGrid`, `updateZonePosition`, `unplacePlace` and `deletePlace`.
None of them writes `title` or `description`. **A region cannot be renamed
anywhere in the application.** `MapOptionsButton` acts on the place currently
being viewed and offers only replace-map, configure-grid and delete.

So this is one decision, not two: if the popover gains an edit surface for
zones it should be a single entry that covers the title, the description and
the area, rather than "Modifica area" moved across on its own and a rename
bolted on later.

**Decided by the DM, 2026-08-30: one "Modifica" entry, opening the panel with
the area inside it.** Not two entries side by side in the popover. So the
popover gains exactly one button for a zone, matching the shape a landmark
already has (SPEC-016 T7's "Modifica"), and the area's redraw is reached from
within that panel rather than from a second place. What the right-click menu
keeps is a separate question this does not settle — the positional entry still
works on the area under the cursor, which is the only way to reach an area
whose place is hard to click. The area half also changes shape in the move — the
right-click entry targets `contextMenuOverArea`, the area the click landed
inside, while a popover entry targets the place already clicked; both end up
arming `editingArea`, so the gesture itself is unaffected.

**The sublabel outlived its entry by one commit.** It first said
"Ridimensiona o sposta" / "Resize or move" while `handleEditArea` armed only
SPEC-009 T5's redraw-to-replace. Redrawing the rectangle elsewhere does move
the area, so the wording was not false about the outcome — but it promised a
_control_ that does not exist, and the DM read it that way. It was corrected
to "Ridisegna il rettangolo" / "Redraw the rectangle", then dropped when the
popover gained its entry, and then the whole menu item went with it.

#### What landed (2026-08-30)

- **`zoneMeta`** (`app/lib/config/geography/zoneMeta.ts`) — the `PageMeta`
  for `title` and `description` that did not exist. Follows `zoneGridMeta`'s
  ADR-0011 precedent exactly: outside the metadata layer's page composition,
  declared all the same so the panel and the mutation share one validator
  and one label key each.
- **`updateZoneDetails`** — the missing mutation. A whole-form save rather
  than `updatePoi`'s partial spread, because the form has no way to express
  what an omitted key would mean. A region is renamable now.
- **`ZoneEditPanel`** (`app/ui/geography/`) — name, description and area in
  one panel, modelled on `MapGridConfigPanel`, not on `MapPOIPanel`.
  Extending the latter was the expected route and was rejected on reading
  it: its form is hardcoded English throughout (against CLAUDE.md's
  bilingual rule), its `editTarget` is a `POI` whose id is a `string` where
  a zone's is a `number`, its save path returns before `kind` is read, and
  `MapMain.tsx` is a second vendored consumer that any new required prop
  would break.
- **The popover** gains one "Modifica" for a zone, per the DM's decision —
  shown for every zone, not only an area, since the name and description are
  the half that had no edit surface at all and a point-placed place has
  those too.
- **Redrawing saves first.** The area half needs the modal gone, so the
  button commits the text and only then re-arms `editingArea` through a
  shared `armAreaRedraw` — the same SPEC-009 T5 commit path the right-click
  menu has always used, now reached with the clicked place as its target
  instead of `contextMenuOverArea`.
- **A point-placed place** gets the area control disabled with a reason
  rather than absent. Drawing a first rectangle onto a point would convert
  it into an area — a different operation, which `updateZonePosition` would
  accept and nobody has specified.

#### And the right-click entry is gone (the DM, 2026-08-30)

Asked as an open question when the popover entry landed, and answered
straight after: **remove it.** `onEditArea`, `showEditArea` and
`editAreaLabel` are gone from `MapContextMenu`'s props, `handleEditArea` is
gone from `WorldMap`, and the `geography.editArea` namespace is deleted from
both catalogues. `armAreaRedraw` survives with one caller instead of two.

**The cost was named and accepted, so record it rather than rediscover it.**
The right-click entry was the only way to reach an area whose _place_ is
awkward to click — under a panel, off-screen, or beneath another marker —
because it targeted the area the cursor was inside rather than a place you
had to hit. Nothing replaces that. If it turns out to bite on the DM's real
map, the fix is to restore a deliberate entry point, not to treat the
removal as a regression: it was a choice between one edit surface and two,
and one won.

`contextMenuOverArea` stays — it still drives `hideAddPlace`, SPEC-009 T4's
containment rule, which is a separate concern from editing.

The five SPEC-009 T5 tests in `WorldMap.test.tsx` that armed the gesture
through the menu now arm it through the popover and panel. They were
rewired, not deleted: the gesture, the `useDrawArea` instance and the
`updateZonePosition` commit are all unchanged — only the way in moved.

### TD-105 ✅ 48 `revalidatePath` calls name a route structure that does not exist, and nothing is cached anyway — **DONE (2026-09-17)**

**Severity:** 🟢 Low · **Effort:** M (was S — see the correction) · **Found:** 2026-08-30, noticed while writing `placeLandmark` for TD-102 — `createPoi`/`updatePoi` revalidate `/geography` where every zone mutation revalidates `/dashboard/geography`

> **Corrected 2026-09-11 — the calls are not inert, and deleting them would be
> a regression.** Finding 2 below holds: there is no server cache. The
> conclusion drawn from it does not. Read in Next 16.3's source, not inferred:
>
> - `revalidatePath` sets `workStore.pathWasRevalidated` **whatever the path
>   names** — `server/web/spec-extension/revalidate.js` carries the line
>   `// TODO: only revalidate if the path matches`.
> - `server/app-render/action-handler.js` skips rendering the page after a
>   Server Action unless that flag is set ("If the page was not revalidated
>   … we can skip rendering the page"). The flag is what makes the action's
>   response carry a fresh render of the page the reader is on; its
>   `x-action-revalidated` header is what makes the client evict its prefetch
>   cache (`client/.../server-action-reducer.js`).
> - So each call is why the page updates in place after a mutation that does
>   not redirect — the map's place/unplace flows, the inline collections. A
>   nonsense path behaves identically, which is all the
>   `/td-105-nonsense-path` probe below showed; no call was ever removed. The
>   prediction, for anyone who wants it empirical: delete the call from
>   `unplacePlace` and `map-unplace.spec`'s count assertion should go red.
>
> **The choice is not delete-or-correct but how to keep the refresh:**
>
> - **`refresh()` from `next/cache`** (new in Next 16) sets
>   `ActionDidRevalidateDynamicOnly` — it says exactly what these calls do
>   today. The one difference: the client evicts its prefetch cache only on
>   `ActionDidRevalidateStaticAndDynamic`, which is what `revalidatePath`
>   sets. Whether that changes back/forward is the "one thing still
>   unverified" below, and it is now the question that decides. Changing the
>   pattern for every mutation wants an ADR first.
> - **Correct the paths** —
>   `revalidatePath("/[locale]/dashboard/<domain>", "page")`: identical
>   behaviour today and right if a cache ever arrives, but
>   still a call named for a cache invalidation whose effect is a refresh.
> - **Deleting is out.** The paragraphs below that recommend it are kept as
>   the original analysis, not as advice.
>
> Effort revised S → M: an ADR, a browser check against a production build,
> and ~50 call sites plus their test mocks — the substitution itself is
> mechanical and does not need Opus.
>
> **Sequencing, noted 2026-09-11:** SPEC-018 T2 moves every dashboard page
> under `app/[locale]/dashboard/[system]/`, so the corrected-path option would
> become `revalidatePath("/[locale]/dashboard/[system]/<domain>", "page")` — one
> more dynamic segment on every call. `refresh()` names no route and is
> unaffected. Decide this after T2 part A lands, or take `refresh()`.

**Two findings, and the second defuses the first.**

**1. None of the 48 calls is in a form that can match.** Pages live at
`app/[locale]/dashboard/<domain>`, so the path begins with a dynamic segment.
Next's own reference
(`node_modules/next/dist/docs/01-app/03-api-reference/04-functions/revalidatePath.md`)
settles it on two points: with rewrites you pass the **destination** path, not
the URL the browser shows, because the function works on the route file
structure; and when the path contains a dynamic segment, `type` is
**required**. `proxy.ts` mounts `next-intl/middleware` with
`localePrefix: "as-needed"`, so `/dashboard/geography` is the source URL,
rewritten internally to `/it/dashboard/geography`. The form that would match
is `revalidatePath("/[locale]/dashboard/geography", "page")`.

| form                              | calls | what is wrong                                               |
| --------------------------------- | ----- | ----------------------------------------------------------- |
| `/dashboard/campaign` and similar | 29    | the _source_ path — the reference's own "Incorrect" example |
| `/geography`, `/npc`, `/spells`…  | 19    | matches nothing: neither source nor destination             |
| passing `type: "page"`            | 0     | required by the `[locale]` segment, never passed            |

**2. There is no cache for them to invalidate.** Verified against a production
build on 2026-08-30, not inferred:

- `pnpm build` marks **every** route `ƒ (Dynamic) server-rendered on demand`.
  The only `○ (Static)` entry in the whole table is `/opengraph-image.png`.
  That follows from the code: every dashboard page reaches `requireSession()`
  → `auth()` → cookies, which forces dynamic rendering.
- Against `pnpm start`, the page's own response carries
  `Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate`.
- Inserting an unplaced zone **directly into the database**, with no mutation
  and no `revalidatePath` anywhere in the picture, moved the rendered
  `unpositionedCount` from 0 to 1 on the very next request, and deleting it
  moved it back. The page reads the database per request.
- The client Router Cache does not hold these either: `staleTimes.dynamic`
  defaults to 0 seconds since Next 15 ("not cached"), and `next.config.ts`
  sets no `staleTimes`.

**So this is not the landmine the first draft of this entry described.** The
worry was that all 48 work by side effect — the reference notes that a Server
Function's `revalidatePath` currently also refreshes previously visited pages,
and says that will be narrowed — and would stop together when Next narrows it.
They will not, because nothing here is cached to begin with. Correcting the
paths would change nothing observable.

_(Superseded 2026-09-11 — deleting them would stop the in-place refresh; see
the correction at the top of this entry.)_ **The fix is therefore to delete
them, or to correct them, and the argument runs the other way than expected.** Deleting is honest about today: 48 calls
that do nothing, one of them (`/geography`) visibly a different kind of
nothing from the rest, is a standing invitation to misread the caching model —
this entry exists because it did. Correcting is the bet that caching arrives
later (PPR, `use cache`, a static shell), and 48 calls that are wrong now
would be equally wrong then, so keeping them "for later" buys nothing.

**One thing still unverified**, and it is the only reason not to delete them
outright without looking: whether any client-side navigation currently leans
on that temporary broad refresh — back/forward in particular, since the
reference notes `staleTimes` does not govern back/forward caching. Checking
that needs a browser session against a production build, which the
curl-and-cookie probe above deliberately did not cover.

**A claim in the code was wrong and was corrected with this entry.** Comments
in `WorldMap.tsx` and `WorldMap.test.tsx` said the count refresh comes from
`revalidatePath("/dashboard/geography")`, "confirmed live in e2e (SPEC-016
T5)". The observation was real; the attribution was not, and e2e could never
have supported it — `playwright.config.ts` starts `pnpm dev`, where Server
Components re-render per request whatever the cache is told. Pointing
`unplacePlace` at `revalidatePath("/td-105-nonsense-path")` leaves
`map-unplace.spec` passing, count assertion included.

_(2026-09-11: this correction was itself half wrong, and both comments were
corrected again. The refresh **does** come from `unplacePlace`'s
`revalidatePath` call — through the flag, not the path. And `pnpm dev` does
not re-render the page after an action that sets no flag: the
`skipPageRendering` branch is the same in dev.)_

**Resolution:** Took the "correct the paths" option the 2026-09-11 correction
left open, not `refresh()` — it keeps today's behaviour identical and needs
no production-build browser check, which `refresh()`'s one behavioural
difference (client prefetch-cache eviction on back/forward) still does. Every
call site now goes through one helper, `revalidateDashboard(domain)` in
`app/lib/utils/revalidateDashboard.ts`, instead of calling `revalidatePath`
directly: `domain` is a closed `DashboardDomain` union (`campaign`,
`deities`, `factions`, `geography`, `magicitems`, `npc`, `spells`,
`treasures`, `world`), so a typo can't compile, and the helper builds
`` `/[locale]/dashboard/[system]/${domain}` `` with `type: "page"` — the
route's real file location per [ADR-0013](./adr/0013-game-systems.md)'s
`[system]` segment, not the browser URL. All ~50 call sites in
`app/lib/data/**` were switched (29 that built a value via `dashboardPath()`

- `DEFAULT_GAME_SYSTEM` only to hand it to `revalidatePath`, plus the 19
  raw-string ones), and both now-unused imports were dropped from the 29. The
  `WorldMap.tsx`/`WorldMap.test.tsx` comments this entry's own history
  corrected twice were updated once more to describe the corrected path
  instead of the nonsense one. Existing unit tests needed no changes beyond
  the call-site edits themselves — none asserted on `revalidatePath`'s
  arguments, only mocked `next/cache` generically, and that mock still
  satisfies the helper's own import of it. See
  [ADR-0014](./adr/0014-corrected-revalidate-paths-behind-a-helper.md) for the
  full reasoning, including why `refresh()` is deferred rather than adopted
  now, and why a shared helper rather than 50 corrected literals.

### TD-106 ✅ A standing lint warning: the error boundary's "Vai alla home" leaves the page with a full document load — **DONE (2026-09-05)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-09-05, by `pnpm lint` reporting one warning where TD-22's policy says the count is zero

`MapErrorBoundary.tsx` renders two recovery buttons. "Riprova" calls
`handleReset`, which clears `hasError` and remounts the map subtree in place.
"Vai alla home" assigned `window.location.href = "/"`, and
`@next/next/no-location-assign-relative-destination` reported it: _"Use
`redirect()` in the render phase, or `useRouter().push()` in Client
Components' event handlers instead."_

**The code did not change; the rule set did** — but not where it was first
attributed, and the correction is the reason this paragraph is here. The
warning was read as arriving with the `next` 16.3.3 bump (PR #239, `ac63000`,
2026-09-01). It did not: `eslint-config-next` is a separate devDependency, and
the lockfile at `ac63000^` already resolves it to 16.3.3. It reached 16.3.3 in
PR #237 (`5dc70ed`, 2026-08-31) and 16.3.0 in `57f0410` (2026-08-10) — and the
oldest plugin copy present in this checkout's store, 16.3.0, already ships the
rule and marks it `recommended`, which is what `core-web-vitals` switches on.
So the warning has stood since **2026-08-10 at the latest**, three weeks longer
than the `next` bump suggests, and possibly longer still: 16.2.12's plugin is
not in the store here, so "arrived at 16.3.0" is the earliest bound that could
be checked rather than a confirmed first appearance.

**Why one warning is worth an entry.** TD-22 took this repo from 293 warnings
to 0 and put every rule back to `error`, so that a regression fails the build
instead of accumulating quietly. A single standing warning is the start of
exactly the pile that policy exists to prevent, and it is not free in the
meantime: it makes `pnpm lint`'s output non-empty, which is where the next
warning hides.

**Resolved as a documented disable, not a behaviour change.** The rule's
suggestion is wrong for this specific call site, on four counts:

1. **The soft path already exists.** "Riprova" is the in-place retry. "Vai
   alla home" is the harder option, for when that did not help. Making it a
   `router.push()` gives the boundary two soft paths and no way out.
2. **Leaflet keeps state outside React** — a map instance, panes attached to a
   container, handlers bound to DOM nodes. A crash mid-lifecycle can leave
   that half torn down. A client-side navigation keeps the same JS heap and
   the same React root, i.e. exactly the state the crash happened in; a
   document load discards it. The property the rule is protecting is the one
   this button must not have.
3. **The recovery path must not depend on the machinery that just failed.**
   A document load is handled by the browser and does not care what state the
   app's router is in.
4. **`useRouter` is a hook, and this is a class component** — error-boundary
   lifecycle methods have no hook equivalent. It could only be threaded in
   from the `MapErrorBoundary` wrapper as a prop, which reintroduces (3).

**What shipped.** The inline arrow became a `handleGoHome` class property, so
that the disable comment has a legal home — a JSX attribute has nowhere to
hang an `eslint-disable-next-line`, and `{/* … */}` between attributes is not
valid JSX. The disable carries its reason inline per the project rule, with
the long form as a doc comment on the method. A regression test in
`MapErrorBoundary.test.tsx` stubs `window.location`, clicks the button and
asserts `href` became `/`; it was confirmed red against a neutered handler
before being kept.

**One thing to know before touching this again:** the rule only reports a
destination it can resolve statically to a relative string — read
`no-location-assign-relative-destination.js`, which returns early from
`getStaticStringPrefix` for anything non-constant. So making the href dynamic,
which is exactly what TD-107's locale fix does, silences the warning as a side
effect. That is evasion, not resolution. **Keep the disable comment and its
reason when the literal `/` becomes a prop** — the decision it records is still
what the code does, and without it the next reader has nothing to distinguish a
deliberate document load from an oversight.

> **Amended 2026-09-11 (TD-107):** the intent above held, the letter did not.
> Once the rule stops reporting, the directive is _unused_, and ESLint flags an
> unused disable directive as a warning — so keeping it would have re-created
> the standing warning this item removed. The reason now lives on as a plain
> comment on the same line, naming the rule; the doc comment and the
> regression test are unchanged.

### TD-107 ✅ "Vai alla home" in the map error boundary drops the reader's locale — **DONE (2026-09-11)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-09-05, while deciding TD-106 — noticed, deliberately not fixed in that change, which was scoped to the lint warning alone

`handleGoHome` navigates to the literal `/`. `i18n/routing.ts` sets
`localePrefix: "as-needed"` with `localeDetection: false`, and next-intl's
`resolveLocale` gates **both** the cookie (prio 2) and the `accept-language`
header (prio 3) on `localeDetection`, falling through to `defaultLocale`. So an
unprefixed `/` always resolves to `it`. A reader on `/en/dashboard/geography`
who hits the error boundary and clicks "Go Home" lands on the Italian
dashboard — and the `NEXT_LOCALE` cookie the LocaleSwitcher wrote does not save
them, because that gate is off. Verified against
`node_modules/next-intl/dist/esm/development/middleware/resolveLocale.js`, not
inferred from the routing comment.

**The fix keeps the document load.** `MapErrorBoundary`, the function-component
wrapper that already resolves the labels through `useTranslations`, can read
`useLocale()` and pass a `homeHref` down beside them; the class assigns that
instead of the literal. Do **not** reach for next-intl's `useRouter().push()`:
TD-106 settled that this button stays a full document load, and the hook cannot
be called from the class anyway.

**Low, and it should stay low.** This is a fallback UI reached only after a
Leaflet crash, and the reader can switch locale back from the dashboard. It is
filed so the locale loss is a known, chosen state rather than a surprise — not
because it is worth a session on its own. Fold it into the next piece of work
that touches this file.

**What shipped.** As planned above: the wrapper reads `useLocale()` and passes
`homeHref={getPathname({ href: "/", locale })}` from `@/i18n/navigation`, so
the prefix rule stays next-intl's rather than being restated here — `/` for
`it`, `/en` for `en` (checked in `applyPathnamePrefix`/`prefixPathname`, which
also strip the trailing slash). Still a document load. The regression test sets
the locale to `en` and asserts the assigned href; it was red against the
literal `/`. **Its `getPathname` is a fake** returning `en:/` — next-intl's
`createNavigation` cannot load under Vitest (a bare `next/navigation` import in
ESM), which is why every other test that touches `@/i18n/navigation` mocks it
too. So the test pins that the boundary asks for home in the reader's locale,
not the prefix rule itself. Not exercised in a browser: reaching the boundary
needs a Leaflet crash. The TD-106 disable directive went unused and was
replaced by a plain comment — see TD-106's amendment.

### TD-108 ✅ A landmark created in this session had no numeric id, and `PlacePopover` converted it as though it did — **DONE (2026-09-09)**

**Severity:** 🟡 Medium · **Effort:** S · **Found:** 2026-09-08, while building SPEC-017 T10 — an e2e caught the same mistake in new code, which is what sent me looking for older copies of it

`usePOIManager.addPOI` gives a new landmark a client id (`poi-1788881303808-3f2a9`) and records the real one in `serverIdsRef` when the create lands. **It never swaps the id on the row itself**, so a landmark created in this session keeps its `poi-…` id until the next `loadPOIs`. `PlacePopover` converts that id twice:

```ts
: { poiId: Number(target.poi.id) };      // the entities-at-this-place key
const attachPoiId = poi ? Number(poi.id) : null;   // AttachEntityButton's pre-fill
```

`Number("poi-1788…")` is `NaN`. Nothing guards the click that opens the popover (`handlePOIClick` checks only `isMeasuring`), so the window is reachable: create a landmark, click it without reloading, and the popover's entity list queries `poiId: NaN` while "Collega un'entità" pre-fills the same. SPEC-016 T4's attach then fails validation at the mutation.

**Reproduced in the app on 2026-09-09, against the real database, and the failure mode is louder than this card predicted.** The guess above — "an error toast, or a silently empty list" — was wrong in the worst direction. A landmark was created on the "Piani di Esistenza" map and clicked without reloading: the popover's "PRESENTI QUI" section listed **137 rows** — every one of the 119 NPCs and 5 deities in the campaign — as present at a landmark that had none. After a reload, the same landmark clicked in the same place correctly said "Nessun personaggio o divinità in questo luogo."

The mechanism is `Number("poi-1788…")` → `NaN` → `fetchEntitiesAtPlace({ poiId: NaN })` → Prisma serialises its arguments as JSON, and `JSON.stringify(NaN)` is `null`, so `where` becomes `{ poiId: null }` and matches every entity not attached to a landmark. (The effect was verified against the database; the generated SQL was not read.) That is worse than an error, because it does not look like one: it reads as a true statement about the world.

**Two corrections to the description above.** "Nothing guards the click" was false — `usePOIManager`'s marker click always checked `serverIdsRef.current.has(poi.id)`. It guarded the wrong half: it refused the _harmless_ click, while the create was still in flight and there was genuinely no row, and permitted the _broken_ one, because once the create resolves the id exists in `serverIdsRef` while `POI.id` is still the client key. So the window opens **when the create succeeds**, not before it does. And the attach half (`AttachEntityButton`'s pre-fill) was not demonstrated: the entity picker could not be driven through browser automation. A "Too many re-renders" crash into the map error boundary was seen once in the `NaN` window and could not be reproduced in the healthy one for comparison, so it is **not** attributed to this item — it wants its own look.

**Fixed by the first shape, not the second — and the second is rejected, not merely unchosen.** `usePOIManager` resolves the row id at the click that needs it and passes it as `onPOIClick`'s second argument; `WorldMap` puts it on `PopoverTarget`'s `poi` variant as `poiId: number`; `PlacePopover` reads that field and converts nothing. The guard now produces the value it used to merely assert, so the two halves cannot drift apart again, and a landmark whose id is unknown cannot reach the popover at all — the invalid state is unrepresentable at that boundary rather than defended against by each consumer.

The second shape — reconciling the id onto the row inside `addPOI` — was described here as "the better one, because it removes the whole class of bug". **That reading was wrong, and it contradicts a decision the code already records.** `usePOIManager`'s doc comment, note 1, says reassigning `POI.id` mid-flight _is_ the bug SPEC-002 §9 predicted: `markersRef` is keyed by that id, so a marker created under the temporary key is orphaned the moment the key changes — visible on the map, absent from the map used to remove it — and it concludes that "a stable key removes the problem rather than managing it". SPEC-002 §9 agrees in its own words: "swapping it mid-flight is where a bug would hide". So reconciliation is not half-built groundwork waiting to be finished; the swap is absent **on purpose**. Doing it anyway would mean re-keying `markersRef`, `operationsRef` and `serverIdsRef` together and atomically — a larger change than this item's S, reversing a recorded decision, and one that would need an ADR rather than a debt fix. Do not re-propose it without that.

**Shipped:** `usePOIManager.ts`, `WorldMap.tsx`, `PlacePopover.tsx`, with three regression tests — the hook hands over the row id once the create resolves (`usePOIManager.test.ts`), `WorldMap` puts it on the target instead of converting the key, and the popover addresses the row for a landmark created in this session (`PlacePopover.test.tsx`). All three needed the client key and the row id to be **different** values to be able to fail: the existing fixtures used `poi.id === "42"` with row 42, where `Number(poi.id)` returns the right answer by accident, which is why nothing caught this before.

**Related:** SPEC-017 T10 (where this was found and worked around for one caller), SPEC-016 T4 (the attach flow that would break), TD-102 (the other half of "an id alone does not say which row").

### TD-109 ✅ No e2e covers the landmark popover's entity list, so TD-108's fix is guarded by unit tests only — **DONE (2026-09-10)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-09-09, closing TD-108

TD-108's bug was invisible at every boundary taken alone and appeared only where they met: the client key became `NaN` in `PlacePopover`, crossed a Server Action, and Prisma's JSON serialisation turned it into `null`, so `fetchEntitiesAtPlace`'s where collapsed to `{ poiId: null }`. The three regression tests TD-108 shipped each cover one boundary with the next one mocked — the hook, `WorldMap`, the popover. None crosses the Server Action and Prisma, which is exactly where `NaN` became a query that matched everything. A later change that reintroduces the conversion by another route — a new consumer of `poi.id`, say — would pass all three.

`e2e/map-landmark-popover.spec.ts` has two cases (edit then delete; send back to the unpositioned places) and neither reads the entity list.

**The spec, and the one condition that lets it fail.** Create a landmark through "Aggiungi luogo" with Kind `poi` (`e2e/helpers/mapContextMenu.ts` already drives the right-click), click its marker **without reloading**, and assert the popover renders `popover.entitiesEmpty` rather than a list. On its own that is vacuous: on the broken code the query is `WHERE "poiId" IS NULL`, and if the e2e database holds no NPC or deity without a landmark, that returns nothing too — the empty state renders and the test passes on the bug. So the spec must guarantee at least one entity with a null `poiId` exists before the click, and should create that row itself rather than trust the seed or another spec's debris. No helper creates an NPC today and there is no `npc-crud.spec.ts` to borrow from; `/dashboard/admin/npc/new` is the UI route. Delete both rows at the end, as the other CRUD specs do.

Watch it fail before trusting it: reintroduce `Number(poi.id)` in `PlacePopover` locally and confirm it goes red. TD-101's spec was green on a vacuous assertion for want of exactly this check.

**Shipped (2026-09-10):** a third case in `e2e/map-landmark-popover.spec.ts`. It creates an NPC through `/dashboard/admin/npc/new` — the landmark-less row the broken query would match — then a landmark, clicks it without reloading, and asserts the popover's empty state before asserting the NPC's name is absent (the empty state replaces the loading line only once the list has loaded, so the absence check cannot pass on a fetch still in flight). Both rows are deleted at the end. **Seen red first:** with `Number(target.poi.id)` restored in `PlacePopover`, the empty state never rendered, and the failure snapshot listed the new NPC — with its "Rimuovi … da questo luogo" button — among the entities present at a landmark created seconds earlier. **One correction to the card above:** `e2e/npc-crud.spec.ts` does exist; its create flow is the one the new case follows.

**Related:** TD-108, TD-101 (an e2e that could not fail), SPEC-016 T1 (`fetchEntitiesAtPlace`).

### TD-110 ✅ "Too many re-renders" took the map down while picking an NPC to attach to a landmark — seen once, not reproduced, not attributed — **DONE (2026-09-10)**

**Severity:** 🟡 Medium (provisional — see below) · **Effort:** S · **Found:** 2026-09-09, during TD-108's in-app reproduction

**What happened.** On the DM's "Piani di Esistenza" map, a landmark created moments earlier — so still carrying its `poi-…` client key, the TD-108 window, before that fix — was clicked; "Collega personaggio" opened `AttachEntityButton`; Tipo was set to NPC; and the NPC `<select>` was set to Adalbert (id 561). The whole map collapsed into `MapErrorBoundary` with "Too many re-renders. React limits the number of renders to prevent an infinite loop.", component stack pointing at a minified `_t`. No write happened: Adalbert's row was unchanged afterwards.

**Why it is not attributed to anything.**

- The selects were driven by browser automation (`form_input`), not by a hand on the native control, so the automation is itself a candidate cause.
- The comparison that would have settled it never ran. After a reload (numeric id, the healthy window) the same automation could not make the NPC `<select>` hold a value at all: it read back empty every time, and neither a native-setter `change` event nor keyboard focus got through. That the select would not keep a programmatically set value is itself unexplained — the automation, or a sign the picker's controlled value is not being stored.
- So three candidates stand, none ruled out: the `NaN` `poiId` pre-fill TD-108 has since removed; a genuine render loop in `AttachEntityButton`'s picker, independent of the id; or an artefact of how the value was set.

**First step — by hand, not by automation.** On current `main` (TD-108 fixed), create a landmark and, without reloading, attach an NPC to it by picking from the native select. Then do the same on a landmark after a reload. If neither crashes, the `NaN` pre-fill was the trigger and this closes with TD-108 as its fix. If either does, it is the picker's own loop — read `app/ui/geography/AttachEntityButton.tsx`'s effects and `onChange` handlers for a state update that re-triggers itself.

The severity is a placeholder. If it reproduces it takes the whole map down, not just the dialog, and is High; if it does not, the item closes.

**Attributed and closed (2026-09-10): TD-108's `NaN` pre-fill was the trigger, and TD-108 is the fix.** Settled deterministically rather than by hand, which also rules the automation out: a throwaway Vitest case rendered the real `Select` (`app/ui/forms/inputs/Select`, no mocks) with `value={NaN}`, and it threw exactly "Too many re-renders" on mount — closed, never opened. With `9` or `0` it rendered cleanly. `Select` holds no state of its own, so the render-phase loop is inside Headless UI 2.2's `Listbox`, the minified `_t` in the stack. The path: `attachPoiId = Number(poi.id)` was `NaN` → `AttachEntityButton`'s `poiId` → `AssignLocationModal`'s `useState(currentPoiId)` → `value={poiId ?? NO_LANDMARK}`, where `??` lets `NaN` through because it is not nullish. The modal mounts the moment an NPC is picked, which is why the crash came exactly then.

- **The second candidate is ruled out.** Neither `AttachEntityButton` nor `AssignLocationModal` calls a setter during render, and the same `Select` with a real id does not loop.
- **The read-back-empty after the reload is by design, not a lost value.** The NPC `<select>` is hardcoded `value=""`: picking an option closes the picker (`isOpen && selected === null`) and mounts `AssignLocationModal`, so the select reads back empty whatever is chosen. Whether the automation's `change` reached React after the reload was not established, and no longer needs to be.
- **The regression test already exists.** TD-108's `PlacePopover.test.tsx` case "addresses the row, not the client key, for a landmark created in this session" asserts that the attach control receives the row id, not the key.
- **No guard was added, deliberately.** A `NaN` check in the generic `Select` or in the modal would defend a value TD-108 made unreachable, and would turn a loud crash into a silently wrong pre-fill — the failure mode TD-108's write-up calls worse than an error. That the crash took the whole map down rather than just the dialog is a question about where `MapErrorBoundary` sits, not about this item.

The by-hand check above was not run; the unit reproduction supersedes it.

**Related:** TD-108, SPEC-016 T4 (the attach flow), TD-107 (the same error boundary).

### TD-111 ✅ A POI load that lands late overwrote places just added, moved or deleted on the map — **DONE (2026-09-11)**

**Severity:** 🟡 Medium · **Effort:** M · **Found:** 2026-09-11, `map-place-repositioning.spec.ts` failing all three CI attempts on PR #267 (run 34620868268), a change that could not have touched it; `main` was green on identical code a minute earlier

**The cause, read out of the CI trace rather than guessed.** Playwright keeps a
trace for the first retry; its network log carries every Server Action's
request and response body:

1. The map fires `fetchPlaceChildren(1)` four times in its first ~1.5s.
   `usePOIManager.loadPOIs` answered each one by replacing the whole list and
   the whole `serverIdsRef` map.
2. The test saved a POI at 25.743. The row appeared optimistically and
   `createPoi` was queued — and Next sends one client's Server Actions **one
   at a time**, so the last startup load, issued earlier, went first (25.806).
3. That load read the database before the create existed and replaced the
   list: the new row vanished.
4. `createPoi` then succeeded (`{"ok":true,"id":6}`, 25.940). Nothing put the
   row back, so the test waited 30s for a row that would never render.

On a fast machine the startup loads settle before the first click; on the CI
runner they overlapped it — the same "init tail on slow environments" family
as TD-100. **For the DM this is real, not a test artefact:** a place added,
moved or deleted right after the map opens could vanish, snap back or come
back until the next reload, although the write itself was saved. Attempts 1
and 3 failed on the drag instead (the row's coordinates never changed); no
trace exists for them, so that they are the same overwrite of an optimistic
_move_ is very likely but not proven.

**Two wrong turns on the way, kept so they are not retaken.** First reading:
the retries failed because the test cleans up only on success, leaving
attempt 1's marker where the retry creates its own. A local probe (fail
attempt 0 after the save, `--retries=1`) disproved it — the retry passed — and
the trace shows the retry had clicked at different coordinates anyway. Second:
that no request left the browser after Save — a misaligned clock; `createPoi`
was sent. The cleanup-only-on-success pattern is still true of every spec in
`e2e/` (none uses `finally` or `afterEach`) and still leaks rows into the e2e
database when a test fails; it just did not cause this.

**The fix.** Every local write stamps the POIs it touches (`touch`, a
sequence counter in `writeSeqRef`/`lastWriteRef`). A load remembers the
sequence it started at; when it lands, it takes the server's version of every
POI nothing touched since, and the local one of everything touched — edited
rows keep their edit, deleted rows stay gone, rows created in this session
are kept even though the snapshot predates them. A snapshot that already saw a
session-created row lists it under its database id; that row is skipped by
id, so it does not show twice. `serverIdsRef` is merged, not replaced — a
replacement also dropped the database id of a POI created during the load,
which a later delete or move of it needs. `POI.id` is never re-keyed (the
2026-09-09 decision in `CLAUDE.md`). A load with no write since it began
behaves exactly as before.

**Tests.** A `usePOIManager.test.ts` block holds a load open, writes, then
lands the load: add, move and delete were red before the fix with exactly the
CI symptoms; two guards (no duplicate row, an untouched load still replaces)
were green before and after. `map-place-repositioning` and `map-poi-crud` pass
locally — which proves no regression, not the fix: the race needs the CI
runner's timing.

**Not investigated:** why the map loads its POIs four times at startup.
Fewer loads would narrow the window without closing it, so it is not a
substitute for the fix above; worth a look if startup cost ever matters.

**Related:** TD-100 (the same slow-environment init tail), TD-101 (this
spec's earlier false green), TD-105 (the same trace shows `createPoi`'s
response carrying `x-action-revalidated: 1` — the flag that entry is about).

### TD-112 ✅ `tailwind.config.ts` is never loaded, so its shimmer, blues and forms plugin are missing from the built CSS — **DONE (2026-09-17)**

**Severity:** 🟡 Medium · **Effort:** S · **Found:** 2026-09-17, while drafting the design-system roadmap entry

Tailwind v4 reads a JavaScript config only through an `@config` directive, and
`app/ui/global.css` has none (it is `@import "tailwindcss"` and nothing else of
Tailwind's). So everything `tailwind.config.ts` declares is silently absent.
Checked against the dev build's CSS on 2026-09-17:

- **`shimmer` keyframes** — absent. `skeletons.tsx` animates with
  `animate-[shimmer_2s_infinite]`, so the loading skeletons very likely do not
  shimmer at all. Not yet confirmed by watching one.
- **`blue-400/500/600` overrides** — absent; `--color-blue-500` is v4's default
  (`#3080ff`), not the config's `#0070F3`.
- **`@tailwindcss/forms`** — not applied, so form controls get Preflight's
  reset only.
- **`gridTemplateColumns["13"]`** — v4 generates `grid-cols-13` natively anyway.

**The fix, in shape:** move the three settings that matter into `global.css`
(`@theme` for the keyframes and, if they are still wanted, the colours;
`@plugin "@tailwindcss/forms"`) and delete the JS file, or add
`@config "../../tailwind.config.ts"`. The first matches v4's CSS-first model,
and it is where a design system's tokens would live (see `docs/ROADMAP.md`,
Phase 5, "A design system"). **Check before merging:** turning the forms plugin
on restyles every input, so look at a form and the map panels afterwards. The
`content` glob that CLAUDE.md rule 8 describes is v3 behaviour too; v4 detects
sources automatically, so that rule's wording should be updated with the fix.

**Resolution:** `tailwind.config.ts` is deleted; `app/ui/global.css` now
carries everything it declared, CSS-first. The `shimmer` keyframes moved into
an `@theme` block (verified emitted — `pnpm dlx @tailwindcss/cli -i
app/ui/global.css -o /tmp/x.css` produces a standalone `@keyframes shimmer`
rule feeding skeletons.tsx's `animate-[shimmer_2s_infinite]`).
`gridTemplateColumns["13"]` was dropped, not moved — v4 generates
`grid-cols-13` natively, confirmed in the same CLI output.

**The `blue-400/500/600` overrides are deliberately NOT carried forward** —
first landed, then reverted in the same PR after CI's `e2e/a11y.spec.ts`
caught what "if they are still wanted" turned out to mean in practice.
Because `tailwind.config.ts` had never been loaded, those overrides had never
been rendered either, so restoring them was a first-time visual change, not a
restoration. The active sidebar link (`nav-links.tsx`'s `bg-sky-100
text-blue-600`) measures 4.58:1 against v4's default `blue-600` but 3.98:1
against the config's darker `#2F6FEB` — under the 4.5:1 WCAG AA threshold for
normal text — which failed `color-contrast` on every dashboard page (one node
each: the one active link). `blue-600` alone has a dozen other call sites
(pagination's active page, several underlined links, `MapPOIPanel`'s and
`MapSearchBar`'s accents); re-auditing and re-tuning each individually was
judged riskier, with no dev server available to verify against, than keeping
the palette nobody has ever seen changed. See CLAUDE.md's "Decisions and
rejected approaches" for the dated entry.

`@plugin "@tailwindcss/forms"` is loaded with `strategy: "class"`, not the
default (global) strategy. Reasoning: the plugin was never actually active
before this fix, so every native `input`/`select`/`textarea` in
`app/ui/forms/inputs/**` and `app/modules/maps/components/map/MapPOIPanel.tsx`
was hand-styled assuming Preflight alone — including Headless UI's `<Input>`,
which renders a bare `<input>` with no `type` attribute, matched by the
plugin's own `input:where(:not([type]))` base rule. Turning on the global
reset would restyle all of them underneath their existing classes (border,
focus-ring, background), and there's no running dev server in this workflow
to check the result against. `class` strategy generates only opt-in
`.form-*` classes; grepping the codebase found no component using one, so
this closes the gap TD-112 identified (the plugin is loaded, its classes are
available) without changing a single rendered pixel. Restyling inputs to use
the plugin's classes, if wanted, is a deliberate follow-up, not a side effect
of this fix.

CLAUDE.md rule 8 reworded: no more `content` glob / `tailwind.config.ts`
reference; points at `global.css`'s `@theme`/`@plugin` instead.

### TD-113 ✅ Admin list pages show nothing on a phone: the table is `hidden md:table` with no fallback — **DONE (2026-09-17)**

**Severity:** 🟠 High · **Effort:** M · **Found:** 2026-09-17, design critique at 375px

`app/ui/components/EntityList.tsx:113` renders the admin table as
`hidden min-w-full md:table`. The Next.js tutorial this app grew from paired
that with an `md:hidden` card list; that half is gone. Below 768px, every admin
list (spells, magic items, NPCs, deities, factions, treasures) shows an empty
grey strip and the pagination, so there is no way to edit or delete from a
phone. Seen on `/admin/spells`: the table measured 0px wide.

**The fix, in shape:** a stacked row per item below `md` (name, the page's
first two columns, edit and delete), built from the same `PageMeta` columns
the table uses rather than a hand-written card. Add an e2e test at a phone
viewport that checks a known row is visible.

**Resolution:** `EntityList.tsx` now renders a second, `md:hidden` `<ul>`
alongside the (`hidden md:table`) table, built from the exact same
`listConfig` — name, `subtitleField`, `columns.slice(0, 2)` — plus edit/delete.
Both surfaces share one `renderRowActions` helper for the table's cell (the
mobile row deliberately leaves out `AssignLocationButton`, per this item's own
scope). `e2e/mobile-viewport.spec.ts` checks a seeded spell's row and its
edit/delete controls are visible at 375×812. Not done: `AssignLocationButton`
on the mobile row for NPC/Deity — out of this item's stated scope, not a gap
in it.

### TD-114 ✅ Pages are wider than a phone screen: a fixed 900px form, a header row that doesn't wrap, and an icon nav that doesn't fit — **DONE (2026-09-17)**

**Severity:** 🟠 High · **Effort:** M · **Found:** 2026-09-17, design critique at 375px

At a 375px viewport the browser's layout width grew to 924px on
`/admin/spells/new` and 784px on `/admin/spells`, so the page is zoomed out or
cut off at the right edge. Three causes:

- `app/ui/forms/EntityForm.tsx:146` — `w-[900px]` on the form wrapper. It
  should be `w-full max-w-[900px]`.
- The list header (search, "N di N trovati", "Nuovo …", "Reset Filtri") is one
  non-wrapping row. At 375px the search box shrinks to its icon and "Nuovo
  Incantesimo" is cut off; at 800px the search box already shows only "Cerca".
- The top nav on small screens (`app/ui/dashboard/nav-links.tsx`) is one row of
  ten icon tiles, several of them doubled with a pencil icon, which runs past
  the right edge. Icons alone also do not say which tile is which domain.

**The fix, in shape:** fix the width on the form, let the header row wrap
(search on its own line below `sm`), and make the small-screen nav either
scroll with a visible affordance or collapse into a menu. Add a phone-viewport
e2e test that checks `document.documentElement.scrollWidth <= innerWidth` on
one list, one form and the overview.

**Resolution:** `EntityForm.tsx`'s wrapper is `w-full max-w-[900px]`. The six
admin list pages' duplicated header block (search, count, "Nuovo …", reset) is
now the shared `app/ui/containers/AdminListHeader.tsx`, `flex-wrap` below `sm`
with the search field taking its own row. `nav-links.tsx`'s tiles are
`overflow-x-auto` on their own (`min-w-0`/`md:contents`) wrapper rather than
sharing the sidebar's row with the language switcher and sign-out, with a
static edge-fade affordance (`md:hidden`) hinting there's more; every tile
link also carries an explicit `aria-label` now, not just the admin "manage"
ones — the visible label is `hidden` below `md`, and `display: none` content
has no accessible name, so an icon-only tile named nothing at all.
`e2e/mobile-viewport.spec.ts` checked `scrollWidth <= innerWidth` at 375×812 on
`/admin/spells`, `/admin/spells/new` and the dashboard overview. Not
independently visually verified — this PR was written without a running dev
server (see its description); the reasoning per cause is in code comments at
each site.

**Follow-up, 2026-09-17, checked in a browser at 375px.** The first pass left
four overflows, found by measuring every dashboard page:

- `/admin/spells` was still 395px wide: `EntityList`'s wrapper was
  `inline-block min-w-full`, which sizes to its content, so the phone list
  outgrew its container and the delete icons were cut off at the right edge.
  It is `block` below `md` now.
- `/spells` (467px): the class and level filter chips did not wrap.
- `/npc` (691px): `NpcCard`'s fixed 360/150/200px columns. They stack below
  `md`; on desktop the name has a fixed `w-48` and the appearance text takes
  the rest, which also finishes TD-118's "name wraps over four lines".
- `/campaign` (674px): the adventure table now scrolls in its own container.
- `ListPage`'s header (public lists) wraps like `AdminListHeader`'s.

The e2e check compared `scrollWidth` with `innerWidth`, which grows with the
content under mobile emulation, so it now compares with the fixed 375px and
covers the three public pages above; the TD-113 test also checks that the
delete button's box ends inside the screen. The extraction had also dropped
TD-135's `role="status"` from the admin count; it is back, with a unit test.

### TD-115 ✅ Dark mode is half there: map components follow the OS setting, the rest of the app does not — **DONE (2026-09-17)**

**Severity:** 🟡 Medium · **Effort:** S (to remove) / L (to finish) · **Found:** 2026-09-17, design critique

24 files have `dark:` classes: `app/ui/geography/*` and the vendored
`app/modules/maps/components/**`. Tailwind v4's `dark:` variant follows
`prefers-color-scheme`, so on a computer set to dark mode those map panels,
menus and popovers turn dark while the page around them, and every other page,
stay light. No page sets `color-scheme` or a dark background.

(The in-app browser pane showed a black page background in dark mode, which
made forms unreadable. That is probably the pane itself, since the page's
`color-scheme` is `normal`, so it is not recorded as a finding. Check once in
real Chrome with the OS in dark mode.)

**The fix, in shape:** this is a decision, not a tweak. Either remove the
`dark:` classes from `app/ui/geography/*` now and leave the vendored module
alone (it is not wired to a theme; the 2026-07-22 "unused is not dead" rule
applies to it), or make dark mode a goal in the design-system spec. The first is
a small change and is the honest state until the spec exists.

**Resolution:** Took the first option. Removed every `dark:` class from all 12
files under `app/ui/geography/*`, and from the 5 vendored
`app/modules/maps/components/map/**` files that are actually live inside the
app — `MapControls.tsx`, `MapContextMenu.tsx`, `MapPOIPanel.tsx`,
`MapErrorBoundary.tsx`, `MapLoadingSpinner.tsx` — since these render inside the
light app the same as `app/ui/geography/*` does and were turning dark under
`prefers-color-scheme: dark` exactly as reported. Left alone, per the
2026-07-22 "unused is not dead" rule: `MapDetailsPanel.tsx`, `MapTileSwitcher.tsx`,
`MapTopBar.tsx`, `MapSearchBar.tsx`, `MapThemeSwitcher.tsx`, `MapUser.tsx` and
`app/modules/maps/components/ui/dropdown-menu.tsx` — all seven are reachable
only through `MapMain.tsx`, which nothing imports (the same dead country-search
subsystem TD-46 already found unreachable), so they never render and cannot
turn dark in practice. Pure class removal, no other restyling — verified by
diffing that only `dark:*` tokens (and the whitespace around them) changed,
confirmed with `pnpm typecheck`/`pnpm lint`/`pnpm test` all green. Added
`app/ui/noDarkClasses.test.ts`, a static scan that fails if any `.ts`/`.tsx`/`.css`
file under `app/ui/**` contains a `dark:` token, so a reintroduced class fails
the suite rather than shipping quietly. **Dark mode itself is deferred to the
design-system spec** (`docs/ROADMAP.md` Phase 5) — this item only made the
current state honest (light-only, consistently), it did not decide whether
dark mode is ever built.

### TD-116 ✅ Two page-title styles: `PageTitle` is Lusitana, `EntityForm`'s heading is bold Inter — **DONE (2026-09-17)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-09-17, design critique

List, detail, search and map pages use `app/ui/typography/PageTitle.tsx`
(Lusitana, `text-2xl`). The create and edit forms use their own
`<h1 className="text-2xl font-bold mb-6">` in `app/ui/forms/EntityForm.tsx:147`,
in Inter. The heading changes typeface when you move from a list to its form.
Section headings (`Avventure`, `Scene`, `Budget dell'avventura`) are a third,
unshared style. **Fix:** `EntityForm` uses `PageTitle`; add a `SectionTitle`
beside it and use it for in-page `h2`s.

**Resolution:** `EntityForm.tsx` now renders `<PageTitle className="mb-6">`
instead of its own `<h1>`. New `app/ui/typography/SectionTitle.tsx`
(`text-lg font-bold`) replaces the three section `<h2>`s in
`AdventureLadder.tsx`, `SceneList.tsx` and `BudgetPanel.tsx` — the first two
were `text-xl`, one size down now, which is the unification this item asked
for. Other unrelated `<h2>`s (`not-found.tsx`, `error.tsx`,
`CrossEntitySearchResults.tsx`, the vendored map module) were left alone —
this item names three specific headings, not every `h2` in the app.

### TD-117 ✅ Two button components with different primary colours, plus hand-rolled buttons — **DONE (2026-09-17)**

**Severity:** 🟢 Low · **Effort:** M · **Found:** 2026-09-17, design critique

- `app/ui/buttons/BaseButton` — violet primary (`violet-600`, chosen for
  contrast in TD-15), white secondary, rose danger. Used in about 40 files.
- `app/ui/button.tsx` — the Next.js tutorial's `Button`, blue (`blue-500`, a
  TD-112 casualty: its intended shade never loads). Still imported by
  `login-form.tsx`, `EntityForm.tsx` and `sidenav.tsx`, so the login page's
  primary action is blue and the rest of the app's is violet.
- Eleven files write `<button>` directly (mostly `app/ui/geography/*`, plus
  `NpcCard.tsx` and `AssignLocationButton.tsx`), each with its own classes.

Not dead code, since it is imported, so this means merging, not deleting.
**Fix:** move the three `button.tsx` callers onto `BaseButton` (adding a
variant if one is missing), then delete `button.tsx`; move the hand-rolled
buttons over where `BaseButton`'s variants fit, and leave the map-control icon
buttons alone if they don't.

**Resolution:** only `login-form.tsx` still imported `button.tsx` by the time
this landed — `EntityForm.tsx` was already on `BaseButton` (TD-114 touched the
same file), and `sidenav.tsx` never imported `button.tsx` at all; its
sign-out `<button>` is hand-rolled and stayed that way (see below). Both
`login-form.tsx` (the submit button, now `disabled` rather than
`aria-disabled` while pending, which also stops a double submit) and
`app/[locale]/dashboard/[system]/error.tsx` (the retry button — same TD-112
blue-500 as the old tutorial `Button`) now use `BaseButton`, and `button.tsx`
is deleted. Of the ~10 files writing `<button>` directly: `sidenav.tsx`'s
sign-out control was left alone — its classes exist to match `NavLinks`'
tile look exactly, not a generic button, and none of `BaseButton`'s variants
reproduce that. `AssignLocationButton.tsx`'s `variant="text"` trigger was
left alone — it is deliberately plain underlined text (a card's own clickable
location label, SPEC-007 T3), not a button in any variant BaseButton has.
`app/ui/geography/*` (`PlaceEntityList.tsx`, `PlacePopover.tsx`,
`MapMeasureTool.tsx`, `MapGridToggle.tsx`, `MapOptionsButton.tsx`,
`WorldMap.tsx`, `AttachEntityButton.tsx`) were left alone as this item's own
"map-control icon buttons" carve-out — visual changes to the map's own module
weren't attempted without a running dev server. `NpcCard.tsx` has no actual
`<button>` (the original count included a comment mentioning one).

### TD-118 ✅ The same domain looks unrelated between its public and admin lists, and admin rows are dominated by buttons — **DONE (2026-09-17, partial)**

**Severity:** 🟢 Low · **Effort:** M · **Found:** 2026-09-17, design critique

- `/spells` is a stack of dark navy accordion rows under two rows of violet
  filter chips; `/admin/spells` is a white table with column filters. The same
  361 spells look like two different apps.
- On `/npc`, the name column is narrow enough that "Aldric Valmonte" and its
  subtitle wrap over four lines, while the place name on the right is set
  larger than the NPC's own name, so the eye goes to the place first.
- Every admin row carries a solid violet "Modifica" and a solid rose "Elimina":
  on a full page that is 20+ saturated buttons, and they outweigh the data.
  Delete already asks for confirmation (`DeleteButton` → `ModalButton`), so a
  quieter icon or ghost style costs no safety.

**Fix, in shape:** row actions become icon buttons with `aria-label`s (secondary
or ghost variant, danger colour on hover only); public rows get a wider name
column and a smaller place label. Unifying the public and admin _layouts_ is a
design-system spec question, not this item.

**Resolution (partial — the two row-action/NPC-card bullets only; the
public/admin visual mismatch is explicitly out of this item's scope, not
left undone):** `EntityList.tsx`'s edit/delete row actions are icon buttons
now (`PencilSquareIcon`/`TrashIcon`), keeping the exact `aria-label`s TD-136
added (`common.table.editItem`/`deleteItem`) — the e2e suite matches row
buttons by a "Modifica"/"Elimina" substring in the accessible name, which the
aria-label still carries even with no visible text. Edit uses the existing
`secondary` variant; delete uses a new `ButtonVariant.ghostDanger`
(`getCSSClasses.ts`) — secondary at rest, rose only on `hover`/`active`,
rather than solid rose always. `NpcCard.tsx`: the appearance column narrowed
600px → 360px (more room for the flex-1 name block beside it), and the place
label went `text-xl` → `text-sm` (was the same size as the NPC's own name).
Not independently visually verified — no running dev server for this PR (see
its description).

### TD-119 ✅ `/world` is a dead end once the world exists — **DONE (2026-09-17)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-09-17, design critique

`app/[locale]/dashboard/[system]/world/page.tsx` shows «Il tuo mondo, «…»,
esiste già.» and nothing else: no link to the map (`/geography`), where the
world actually is. **Fix:** link to `/geography` from that message, or redirect
there, since the page has nothing else to do once the world exists.

**Resolution:** Added a "Vai alla mappa" / "Go to the map"
(`world.page.viewMapLink`, both catalogues) link next to the "already exists"
message, using the same `Link` + `dashboardPath` + `isGameSystem`/`notFound`
pattern `geography/page.tsx` already uses for its reverse link. Nothing left
undone.

### TD-120 ✅ Form layout: tiny all-caps labels, short description boxes, and "Reset Filtri" in the Italian UI — **DONE (2026-09-17)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-09-17, design critique

- Form labels are small, bold and all caps (`NOME`, `TEMPO DI LANCIO`). All caps
  slows reading and adds little here, where the field is right below.
- On the spell form, `Descrizione` and `Ai livelli superiori` are the long
  content, but their textareas are about four lines tall, while the short
  selects get the prominent top row. They should be taller (or grow with their
  content).
- The Italian catalogue's `reset` is "Reset Filtri" (`messages/it.json:86`),
  half English. Suggest "Azzera filtri".

**Resolution:** `FormLabel.tsx` dropped `font-bold uppercase` for
`text-sm font-medium text-gray-900` (normal case, readable). Added a `tall?:
boolean` flag to `PageMeta`/`FormField`, read by `InputComponent` and
`TextareaInput` — a taller box (`h-[280px]` vs `h-[150px]`) declared through
the metadata layer, not hardcoded per domain. Set on the shared `description`
field (`pageMetaFields.ts`, so every domain's description grows, not just
spells') and on `spells.upcast` ("Ai livelli superiori"). `common.filters.reset`
is now "Azzera filtri". Left undone: reordering fields so the long textareas
aren't below the short selects — the TD's fix-in-shape only asked for height,
and reordering touches per-domain form layout (`app/ui/<domain>/`), a
separate, larger change.

### TD-121 ✅ The world map opens with the image at about half the canvas — **DONE (2026-09-17)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-09-17, design critique; seen once

On `/geography` ("Piani di Esistenza") at a 1280px viewport, the map image took
about half the canvas width, with a wide grey margin on every side. Seen once
and not investigated: the initial `fitBounds` padding may be deliberate, so read
`WorldMap.tsx`'s initial view before changing it. If it isn't, fit the image to
the canvas on first load.

**Resolution: not by design — a stale container-size race, not a padding
value.** `WorldMap.tsx`'s image-bootstrap effect never passes a `padding`
option to `fitBounds` (nor to the interim `setView`), so a deliberate margin
was never in the code to begin with; TD-81/TD-87's own comments and tests
are entirely about _zoom_, not padding. The actual mechanism: `LeafletMap.tsx`
(`app/modules/maps/components/map/LeafletMap.tsx:119-126`) — the vendored
component that constructs the Leaflet instance — calls `map.invalidateSize()`
itself, but only after a `requestAnimationFrame` plus a 100ms `setTimeout`,
"to ensure proper tile rendering." `WorldMap.tsx`'s own `getBoundsZoom`/
`fitBounds` calls, both at mount and on the image's `load` event, read
Leaflet's cached container size — and if that 100ms timer hasn't fired yet
(plausible for a cached image that loads almost immediately, which is
consistent with this being "seen once" rather than every time), the fit is
computed against whatever size the container had at construction, not its
final laid-out size — same shape as the DM's report: too small, margin on
every side, since the container in front of the DM is genuinely larger than
the one the map fit itself to.

**Fix:** `WorldMap.tsx` now calls `map.invalidateSize({ animate: false })`
itself, inside the existing `runWithoutClosing` wrapper, immediately before
each `getBoundsZoom` call (both the interim framing and the TD-81 corrective
re-fit on image load) — forcing a fresh measurement at the exact moment it's
needed, independent of `LeafletMap.tsx`'s own delayed call. `LeafletMap.tsx`
itself is untouched (vendored, and its existing call is harmless, just not
sufficient on its own for this timing). Regression test:
`app/ui/geography/WorldMap.test.tsx`'s "re-measures the container's real
size before fitting... (TD-121)" — confirmed to fail without the fix
(`invalidateSize` called 0 times) before restoring it. No UI copy or message
catalogue change; this is a rendering fix, not a copy one.

### TD-122 ✅ Create and update actions validate their input, then write the unvalidated copy — **DONE (2026-09-17)**

**Severity:** 🟠 High · **Effort:** M · **Found:** 2026-09-17, tech-debt audit

Every entity and campaign action runs `safeParse(formData)` and then writes
from `formData`, not from `parsed.data`. Confirmed in
`app/lib/data/treasure/createTreasure.ts:24-33` and
`app/lib/data/deities/updateDeity.ts:24-33`; the same shape is in
`updateSpell`, `updateMagicItem`, `updateFaction`, `updateNpc`,
`campaigns/updateCampaign`, `campaigns/updateAdventure` and the create actions
(`createScene.ts:28-41`, `createCampaign.ts:28-37`, …). Consequences:

- **Undeclared keys are written.** `buildEntitySchema.ts:21-22` says unknown
  keys "are stripped, not rejected", but that holds only for `parsed.data`.
  The update actions copy every key of `formData`, so
  `updateDeity({ id, zoneId, poiId })` would set a location while skipping
  `assignLocation`'s rules (the exclusive pair, TD-93's guard).
- **Coercions are thrown away.** `treasureMeta.ts:34-47` turns `""` into
  `null` and `"20"` into `20`, but `createTreasure` writes the raw string to
  `value Int?` (`schema.prisma:332`). The text input stores a string
  (`TextInput.tsx:35`, `InputComponent.tsx:66-72`), so saving a treasure with
  a value should be rejected by Prisma. Read from the code, not reproduced:
  the unit tests pass numbers and `e2e/treasures-crud.spec.ts` never fills the
  field. Reproduce it first, as the regression test.
- `where: { id: formData.id }` uses the id before Zod has coerced it.
- `createSpell`, `updateSpell` and `deleteSpellById` have no unit tests (TD-80
  covered the other domains).

CLAUDE.md rule 2 says validate before writing, and this satisfies it in
letter only. **The fix, in shape:** every action writes from `parsed.data`,
restricted to the declared keys. Add regression tests for `value: "20"` and
for an extra `zoneId` key, and add the missing spell action tests.
**Related:** TD-02, TD-80, TD-93.

**Resolution:** all six entity actions (`create*`/`update*` for spells,
magic items, NPCs, deities, factions, treasure) and all ten campaign
create/update actions now read from `parsed.data`. Zod strips undeclared keys
and leaves absent optional keys absent, so an update writes exactly the
declared fields the payload carried, coerced, and `where` uses the coerced
`id`. Because the schemas are built from a runtime field list, their output
type is widened; each action narrows it with one commented assertion
(`as Partial<T> & { id: number }` / `as Omit<T, "id">`) rather than a new
typed builder. Regression tests: `createTreasure` with `value: "20"` and
`""`, `updateDeity` with extra `zoneId`/`poiId`, a string id, and a partial
payload; new `createSpell`, `updateSpell`, `deleteSpellById` tests.

### TD-123 ✅ `MapPOIPanel` still has 18 hardcoded English strings, including the confirm before deleting every landmark — **DONE (2026-09-17)**

**Severity:** 🟠 High · **Effort:** S · **Found:** 2026-09-17, tech-debt audit and accessibility review (both found it)

`app/modules/maps/components/map/MapPOIPanel.tsx` is live (`WorldMap.tsx`
renders it), but under `/it` it shows English: toasts (lines 437, 452, 465,
474, 481, 494, 518), `title=` attributes (165, 189, 199), placeholders (659,
668, 766, 784), "Add"/"Import"/"Export" (805, 814, 824), "No places yet",
"Edit Place"/"Add Place", and a `"Close"` `aria-label` (1004). Screen
readers read these with an Italian voice (WCAG 3.1.2). TD-95 is marked done for
this file but moved only five strings; the "Svuota" button on the same row
already uses `t()`.

The worst case is line 572: a native
``confirm(`Are you sure you want to delete all ${pois.length} POIs?`)``
guards `clearAllPOIs` (`usePOIManager.ts:641-669`), which permanently deletes
every landmark on the map on the server. **The fix, in shape:** move all of
these strings into both catalogues, and replace the native `confirm` with the app's
confirm dialog (as `DeletePlaceButton` does). **Related:** TD-95, TD-21.

**Resolution:** All of the enumerated strings (toasts, the three list-item
`title=` attributes, the four placeholders, the Add/Import/Export button
labels, the empty state, the Edit Place/Add Place form heading, and the Close
`aria-label`) now read from `geography.poiPanel.*` in both `messages/en.json`
and `messages/it.json`, added through `t()` (`POIListItem` now calls
`useTranslations()` itself for its own tooltips). The native `confirm()`
before `clearAllPOIs` is replaced with a `Modal` + Cancel/Delete `BaseButton`
pair, the same shape `DeletePlaceButton` and `MapUploadControl`'s
replace-confirmation use, gated on a new `isClearAllConfirmOpen` state; the
confirm and cancel paths each have a test (`MapPOIPanel.test.tsx`), including
that Cancel leaves `onClearAll` uncalled.

A second pass (same PR, separate commit) finished the sweep so the panel
shows no English under `/it` at all: the in-form field labels (Kind,
Coordinates, Category, Map image, Title, Description), the
Back/Save/Saving/Update button text, the place-count text (now one ICU
plural key, `geography.poiPanel.placeCount`, replacing the two hand-built
`{n} {n === 1 ? "place" : "places"}` sites), and the two
"Click to select location on map"/"Click on map to select location" prompts
are now translated too. The last one is still TD-133's territory for the
underlying _interaction_ — no keyboard path reaches it yet — but the text
itself no longer needs to wait on that rework, so it moved into the
catalogues here rather than staying hardcoded until TD-133 lands.

### TD-124 ✅ Server-written error messages reach the Italian UI in English — **DONE (2026-09-17)**

**Severity:** 🟡 Medium · **Effort:** M · **Found:** 2026-09-17, tech-debt audit

About 14 action sites return literal English messages:
`checkPlacement.ts:73` (`Overlaps an existing area: ${title}.`),
`createNpc.ts:60`, `updateNpc.ts:42`, `placeZone.ts:108,114`,
`createRootPlace.ts:45`, `resolveLocationAssignment.ts:37,57`, and the
`reorder*.ts` actions. `WorldMap.tsx:511-528` passes the first message to the
panel as-is, and `FormErrorSummary.tsx:38` joins them as-is; Zod's own default
messages take the same path. **The fix, in shape:** actions return message
keys plus parameters, and the render boundary translates them, per
[ADR-0007](./adr/0007-message-key-resolution-boundary.md).
**Related:** TD-21, TD-62.

**Resolution:** `MutationResult.errors` (and the `createPoi` / `createPlace` /
`createRootPlace` results) is now `FieldErrors` — per field, a list of
`{ key, values? }` whose `key` is a `FieldErrorKey`, listed once in
`FIELD_ERROR_KEYS` and mirrored by `common.fieldErrors` in both catalogues
(a test holds the three in step, placeholders included). Every
`parsed.error.flatten().fieldErrors` became `toFieldErrors(parsed.error)`,
which derives a key from Zod's issue code and bounds and discards Zod's
English message; custom schema messages (`positiveAmount`, `lootLinksBoth`,
`landmarkWithoutZone`) are keys themselves. All hand-written refusals —
the sites listed above plus `createPlace`, `placeLandmark`,
`unplaceLandmark`, `unplacePlace`, `updateZonePosition`,
`checkTreePlacement` and both `assignLocation`s — use `fieldError(...)`;
TD-125's `validateAndReorder` now takes its `mismatchMessage` as a
`FieldErrorKey`.
`FormErrorSummary`, `BespokeFormErrorSummary` and WorldMap's two toasts
translate through `resolveFieldErrors` / `resolveFirstFieldError`
(ADR-0007 addendum). `AssignLocationModal` no longer swaps in its own
message by `code`: the server's `alreadyAtLocation` key now carries that
copy (moved from `common.locationModal.alreadyPlaced`, and the e2e spec
reads it from there), and `noZonesAvailable` moved alongside it.
Deliberately left: path-less (form-level) Zod issues are still dropped,
exactly as `flatten().fieldErrors` dropped them; route-handler JSON errors
(`app/api/**`, `parseIdParam`) are not field errors and are out of scope.

### TD-125 ✅ The four reorder actions accept duplicate ids, and a failed reorder says "Delete failed" — **DONE (2026-09-17)**

**Severity:** 🟡 Medium · **Effort:** S · **Found:** 2026-09-17, tech-debt audit

`reorderScenes.ts:46-50`, `reorderLoot.ts:44-48`,
`reorderSceneCreatures.ts:44-48` and `reorderAdventures.ts:50-54` check only
`length === size && every(has)`. With existing rows `{1,2,3}`, the list
`[1,1,2]` passes: row 3 is never updated and ends up sharing a position.
Nothing in `schema.prisma` makes `(parent, position)` unique, and no test sends
duplicates. On failure, `SceneList.tsx:86`, `LootList.tsx:78` and the other
two lists show `common.deleteButton.deleteFailed`, with no try/catch around
the call. The four actions are near-copies of each other, as are the four
`move*` handlers. **The fix, in shape:** one shared validate-and-reorder helper
that also rejects duplicate ids, a reorder-specific error message, and possibly
a unique index on position.

**Resolution:** Added `app/lib/data/campaigns/validateAndReorder.ts`, one
shared helper `reorderScenes`/`reorderLoot`/`reorderSceneCreatures`/
`reorderAdventures` now call — each action still owns its own Zod schema,
`requireSession` and `revalidatePath`, but the lookup-check-transaction body
is one function. The membership check is now `Set` size on both sides
(`givenIds.size === orderedIds.length && givenIds.size === existingIds.size
&& orderedIds.every(...)`), which catches a duplicate id as well as a
mismatched list — `validateAndReorder.test.ts` reproduces the exact `{1,2,3}`
/ `[1,1,2]` case from this card, plus one regression test per reorder action.
Added `common.reorder.failed` ("Reorder failed" / "Riordino non riuscito") to
both catalogues, and wrapped each list's `move*` call in a try/catch so a
thrown `DatabaseError` (never wrapped before) shows the same message instead
of going unhandled. **Deliberately not done: a `(parent, position)` unique
index.** It would need a migration, and it complicates the in-transaction
position swap — the transaction writes every row's position 1-indexed in one
pass, and a unique index would make an intermediate state within that same
transaction collide with the row it's about to move past (position 1 written
to row A while row B temporarily still holds position 1 depends on statement
ordering under a same-transaction unique constraint, which Postgres does not
guarantee to defer without `DEFERRABLE INITIALLY DEFERRED`). The `Set`-based
application-level check closes the actual bug without that migration.

### TD-126 ✅ Campaign forms stay on "saving" if a save throws, and most actions don't wrap database errors — **DONE (2026-09-17)**

**Severity:** 🟡 Medium · **Effort:** S · **Found:** 2026-09-17, tech-debt audit

`SceneForm.tsx:97-106` runs `await createScene(...)`, then
`setIsSaving(false)`, with no try/finally; the same holds in `LootForm`,
`SceneCreatureForm`, `CampaignForm`, `AdventureForm` and `AdventureInfoForm`.
The geography forms (`ZoneEditPanel`, `MapGridConfigPanel`) handle this
correctly. Most create and update actions (campaigns, spells, deities, magic
items, treasure, factions) don't wrap the Prisma call with
`toDatabaseError`, unlike `createNpc.ts:37-63` and the map actions, so a
database or session error throws unwrapped, the client doesn't catch it, and
the user sees nothing. **The fix, in shape:** one shared submit hook with
try/finally and an error toast for the six forms, and `toDatabaseError` in the
actions. **Related:** TD-10, TD-13.

**Resolution:** new `app/lib/hooks/useMutationSubmit.ts` owns the saving
flag, the returned field errors and a `submit` with try/finally; a thrown
action logs to the console and shows `common.form.saveFailed` (added to both
catalogues). The six campaign forms use it and refresh only when it resolves
`true`. The 20 create/update actions that lacked it (campaigns, spells,
deities, magic items, factions, treasure) now wrap their Prisma write with
`toDatabaseError`. Tests: the hook, a thrown-save regression in `SceneForm`,
and a `DatabaseError` case in six action tests. The geography panels keep
their own handling, deliberately.

### TD-127 ✅ `WorldMap.tsx` is 1,329 lines and handles eight concerns — **DONE (2026-09-17)**

**Severity:** 🟡 Medium · **Effort:** L · **Found:** 2026-09-17, tech-debt audit

`app/ui/geography/WorldMap.tsx` has 57 hook calls, about 30 `handle*`
callbacks (lines 259-920) and 9 open/mode flags (164-197). It covers the
popover, measuring, upload, the grid, area drawing, positioning places, POI
import/export and loading the map image. It was 114 lines when TD-46
described it. `app/modules/maps/hooks/usePOIManager.ts` is 837 lines.
**The fix, in shape:** extract focused hooks (`usePlacePopover`,
`useAreaDrawing`, `usePlacePositioning`, `usePOIFileIO`), following
`app/modules/maps/`'s structure. Do it before the next map feature, not
alongside one. **Related:** TD-46, TD-131.

**Resolution:** `WorldMap.tsx` went from 1,355 lines to about 700, one
pure-move commit per hook, each hook with its own test file under
`app/ui/geography/hooks/`: `useMapImageOverlay` (the overlay effect and
framing), `useMeasureTool`, `usePlacePopover` (target, click handlers,
zone actions), `usePOIPanel` (the drawer's controlled state and point
picking), `useAreaDrawing` (both `useDrawArea` instances and the redraw
save), `usePlacePositioning` (the unplaced pool, picker rows and the
placement) and `usePOIFileIO`. They live in `app/ui/geography/hooks/`, not
`app/modules/maps/hooks/`, because they depend on `app/ui/geography` types
(`PopoverTarget`) and are `WorldMap`'s own, not the module's. Each hook
that owned part of the old `parentId` reset block now resets its own slice,
with the same "adjusting state during render" pattern; what each reset
covers is unchanged (draw-an-area mode and point selection still survive a
descend). What stays in `WorldMap` on purpose: the places refetch token,
the wiring of the three mutually exclusive crosshair modes (`onArm` /
`disarm`), the map-click containment check (it needs the area children,
which need `useAreaDrawing`'s `editingArea`), `handleAddPlace`, and the
three landmark popover actions — they need `usePOIManager`, which needs
`usePlacePopover`'s `handlePOIClick` first. The map decisions in
`CLAUDE.md` (stable `POI.id`, the removed "Modifica area" entry, the
`revalidatePath` reasoning) moved with their comments; nothing about them
changed. `WorldMap.test.tsx` passes unchanged apart from TD-128's two
`waitFor`s. `usePOIManager.ts` was not touched. The map e2e specs were not
run locally.

### TD-128 ✅ `WorldMap`'s GeoJSON import skips the schema that `MapMain`'s import uses — **DONE (2026-09-17)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-09-17, tech-debt audit

`WorldMap.tsx:921-924` imports the result of `JSON.parse(text) as POIGeoJSON`
directly; `MapMain.tsx:193` runs `poiGeoJSONSchema.safeParse` first. A
malformed file fails deep in `usePOIManager.importGeoJSON` (712-778), or
produces one server rejection per feature instead of one clear error. The two
files also duplicate the export/import handlers. **The fix, in shape:**
validate with `poiGeoJSONSchema`, and share one import/export helper.
**Related:** TD-14, TD-02b.

**Resolution:** `app/modules/maps/lib/utils/poiGeoJSONFile.ts` holds
`downloadPOIGeoJSON` and `readPOIGeoJSONFile`, which validates with
`poiGeoJSONSchema` and throws on a malformed file. `WorldMap` (through
`usePOIFileIO`, TD-127) and `MapMain` both use it. Each caller keeps its
own toasts: `WorldMap`'s come from the catalogue, while `MapMain`'s
hardcoded English strings were left as they are (vendored, and not
rendered by any route). Regression test: `usePOIFileIO.test.ts` rejects a
well-formed JSON file with a bad category and non-numeric coordinates
before `importGeoJSON` runs. `WorldMap.test.tsx`'s two import tests now
`waitFor` their assertions, because the extra validation step adds a tick
after the `void` `onImport` wrapper returns.

### TD-129 ✅ Map place and POI schemas restate field rules instead of using `zoneMeta` — **DONE (2026-09-17)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-09-17, tech-debt audit

`placeSchema.ts:18-19`, `poiSchema.ts:15-16` and `rootPlaceSchema.ts:12`
declare their own `title`/`description` rules; `zoneMeta.ts:28-32` itself
calls `placeSchema` "rule-2-non-compliant". The two already disagree: creating
a place accepts `description: ""` (`createPlace.ts:78-79`), while editing
rejects it (`zoneMeta.ts:62`, `.min(1)`), so "no description" can be stored two
ways. **The fix, in shape:** build these schemas from `zoneMeta`'s validators,
as `updateZoneDetails` already does. **Related:** TD-02, TD-104.

**Resolution:** `placeSchema.ts`, `poiSchema.ts` and `rootPlaceSchema.ts` now
use `zoneMeta.title.validator`/`zoneMeta.description.validator` directly,
the same validators `updateZoneDetails` already built its schema from —
`zone`/`poi` both write to a nullable `description` column, so the same
"empty string refused, only `null`/`undefined` mean unset" rule applies to
both. Resolved the "" disagreement in `zoneMeta`'s direction, not
`placeSchema`'s: `""` is now refused on create the same way it already was
on edit, so "no description" only ever reaches the column as `null` — never
stored as an empty string beside it. This is a behaviour change (a direct
`description: ""` payload to `createPlace`/`createPoi` now fails validation
where it used to succeed), but every UI caller (`MapPOIPanel.tsx:460,470`)
already sends `formData.description.trim() || undefined` for a blank box, so
no in-app flow is affected — confirmed by reading both call sites, not by
running e2e. Regression tests added to `placeSchema.test.ts` and
`poiSchema.test.ts` covering the empty-string rejection, an omitted
description, and a real description.

### TD-130 ✅ Validator helpers copied into five files — **DONE (2026-09-17)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-09-17, tech-debt audit

`nullableToOptional` is defined in `sceneMeta.ts:35`,
`sceneCreatureMeta.ts:23`, `campaignMeta.ts:27`, `adventureMeta.ts:43` and
`zoneMeta.ts:15` (whose comment says it is "the fifth local copy").
`nullableAmountValidator` is in four meta files, and `treasureMeta.ts:44-47`
writes the same logic inline. **The fix, in shape:** move both into one shared
validators module under `app/lib/utils/`.

**Resolution:** Added `app/lib/utils/validators/nullableToOptional.ts` and
`app/lib/utils/validators/nullableAmountValidator.ts` (with their own unit
tests), same one-function-per-file shape as `optionValueValidator.ts` in the
same directory. Removed all five local `nullableToOptional` copies
(`sceneMeta`, `sceneCreatureMeta`, `campaignMeta`, `adventureMeta`,
`zoneMeta`) and all four local `nullableAmountValidator` copies (`sceneMeta`,
`sceneCreatureMeta`, `lootMeta`, `adventureMeta`), plus `treasureMeta.value`'s
inline `z.preprocess` — all now import the shared functions. Pure refactor:
no validator's accepted input or output type changed, confirmed by the
existing meta/schema test suites passing unchanged plus the two new files'
own tests.

### TD-131 ✅ Unused vendored map utilities still include Earth-geometry maths (ask before deleting) — **DONE (2026-09-18)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-09-17, tech-debt audit

`app/modules/maps/lib/utils/coordinates.ts:140-159` still has a haversine
`calculateDistance` (Earth radius 6371e3) and ±90/±180 clamping helpers. About
40 exports across `coordinates.ts`, `maps.ts` and `validation.ts` have no
caller outside their own tests; only `formatDecimalDegrees` and
`isValidBounds` are used, and `isValidCoordinate` is defined twice.
`poiSchema.ts:18-25` explains why geographic bounds are wrong for these pixel
maps, so a later session reusing one of these helpers would add a bug. These came in
with the vendored library, so CLAUDE.md's "unused is not dead" applies.
**Decision needed from the DM:** delete them, or mark them as vendored and not
for use on pixel maps. **Related:** TD-94.

**Resolution:** The DM chose to keep them (2026-09-18). Added a header
comment to `coordinates.ts`, `maps.ts` and `validation.ts` marking them
vendored and not for use on the app's own pixel maps, pointing at
`app/lib/data/validation/poiSchema.ts`'s `lat`/`lng` comment for why
geographic bounds and haversine distance are wrong for this app's image-
overlay coordinates. The duplicate `isValidCoordinate` (`coordinates.ts` vs
`validation.ts`) was left as two copies rather than merged: each is only
called within its own file, and `validation.ts`'s version also rejects
non-number/`NaN` input, so the two aren't quite identical — noted in
`validation.ts`'s new header instead of merged. Nothing deleted. Recorded in
CLAUDE.md's "Decisions and rejected approaches".

### TD-132 ✅ Leftover inline styles and Italian comments — **DONE (2026-09-17)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-09-17, tech-debt audit

- `app/modules/maps/hooks/useGeolocation.ts:111` builds marker HTML with
  `style="width: 16px; …"`, the pattern TD-72 removed elsewhere (the hook is
  used only by the vendored `MapControls`/`MapSearchBar`).
- `app/ui/components/Spinner.tsx:9,25` uses `style={{…}}` and has Italian
  comments at lines 10 and 20.
- `app/ui/geography/PlacePopover.tsx:254` sets `style={{ left, top }}`. That is
  a real runtime position, but rule 8 has no written exception for it.

**The fix, in shape:** switch the first two to Tailwind classes, translate the
comments, and add the runtime-position exception to CLAUDE.md rule 8.
**Related:** TD-72.

**Resolution:** `useGeolocation.ts`'s marker `<div>` switched to the same
literal-class-in-a-`divIcon`-`html`-string pattern already used elsewhere in
`app/modules/maps/hooks/` (`useMapMarkers.ts`, `useNavigableChildren.ts`,
`usePOIManager.ts` all use `border-3 border-white`, matched here for
consistency).

`Spinner.tsx` turned out to need more than a literal swap: its `size` prop is
a runtime pixel number, which Tailwind's static class extraction fundamentally
can't turn into an arbitrary-value class (`w-[${size}px]` is never a complete
string in the source, so the scanner never sees it). Two different fixes,
depending on which style object:

- The five bars' width/height/left/top were pixel math derived from `size`
  (`size / 2.5`, `size / 2 - size / 5`, …) — every one of those reduces to a
  fixed percentage of the container _regardless of `size`_ (40%, 12.5%, 30%,
  43.75%), so they became ordinary static arbitrary-value classes
  (`w-[40%] h-[12.5%] left-[30%] top-[43.75%]`) that scale with the container
  instead of being recomputed from a prop.
- The outer container's own `width`/`height` has no such trick — it's
  genuinely `size` pixels — so `size` is now a `keyof` of a small
  `SIZE_CLASSES` lookup (40/60/80/100/120/160/200 → literal `w-<n> h-<n>`
  classes on Tailwind's 4px spacing scale) instead of an arbitrary number.
  This does narrow the prop's type. Verified safe: grepped for every call
  site (`<Spinner`) and the component is unused anywhere in the app today, so
  nothing was passing a size outside that set, or any size at all.
- The per-bar `rotate` baseline (driven by loop index, not `style`) moved to
  framer-motion's `initial`/`animate` props instead — idiomatic for the
  library, and not something rule 8 was ever meant to police (framer-motion's
  own `motion.div`s legitimately carry a DOM `style` attribute for whatever
  they're actively animating; confirmed by running the new test with a
  blanket "no `[style]` anywhere" assertion, which failed against
  framer-motion's own elements, not the code being fixed — narrowed to the
  specific wrapper `Spinner.tsx` used to set `style` on directly).
- Comments translated to English.

Added `Spinner.test.tsx` (new — none existed) covering the container-sizing
class and the absence of an inline style on the element this fix touched.

CLAUDE.md rule 8 now has a written exception for `PlacePopover.tsx`'s
`left`/`top` (a genuine runtime screen coordinate, no finite class set could
express it), explicitly scoped narrow enough that it doesn't retroactively
excuse `Spinner.tsx`'s case, which turned out not to need it.

### TD-134 ✅ Filter chips don't expose their pressed state — **DONE (2026-09-17)**

**Severity:** 🟡 Medium · **Effort:** S · **Found:** 2026-09-17, accessibility review (WCAG 4.1.2)

On `/spells`, an active class or level chip only gains `bg-violet-700`;
`aria-pressed` stays unset. `BaseButton/getCSSClasses.ts:26-32` defines the
`selected` look, but `BaseButton/index.tsx` never maps `buttonState` to
`aria-pressed`. **The fix, in shape:** set
`aria-pressed={buttonState === ButtonState.Active}` on toggle-style buttons,
with a unit test.

**Resolution:** Added an `isToggle` prop to `BaseButton` — when set,
`aria-pressed` reflects `buttonState === ButtonState.Active` (true/false, on
every render branch: link, onClick button, submit button); when unset (the
default), no `aria-pressed` is rendered at all, so plain action buttons
(save, delete, ...) are unaffected even when their own `buttonState` happens
to be `Default`. `SelectButtonery`'s two chip usages (the "all" button and
each option) now pass `isToggle`. Unit tests in
`app/ui/buttons/BaseButton/index.test.tsx` (new) and an addition to
`SelectButtonery.test.tsx`.

### TD-135 ✅ Result counts change without being announced — **DONE (2026-09-17)**

**Severity:** 🟡 Medium · **Effort:** S · **Found:** 2026-09-17, accessibility review (WCAG 4.1.3)

Typing in search (`app/ui/search.tsx:15-25`) re-renders
`CrossEntitySearchResults`, but its group headings ("Incantesimi (6)",
`CrossEntitySearchResults.tsx:108-109`) have no `aria-live` ancestor. The same
applies to the list pages' "361 di 361 incantesimi trovati" counter.
**The fix, in shape:** put the count in a `role="status"` element.

**Resolution:** Wrapped just the numeric count inside each search group's
`<h2>` in a `<span role="status">`, so a screen reader announces the changed
number without re-announcing the whole heading. `ListPage.tsx`'s "N of M
found" counter div now carries `role="status"` directly (it holds nothing
but the count). Unit tests added to `CrossEntitySearchResults.test.tsx` and
a new `ListPage.test.tsx` (the component had none before).

### TD-136 ✅ Admin row buttons all announce as "Modifica" / "Elimina" — **DONE (2026-09-17)**

**Severity:** 🟡 Medium · **Effort:** S · **Found:** 2026-09-17, accessibility review (WCAG 2.4.6, 4.1.2)

`EntityList.tsx:203-215` passes `t("common.table.edit")` and
`DeleteButton.tsx:49` passes `t("form.delete")`, with no item name. The name
reaches only the confirm modal's title. In a screen reader's button list, every
row reads the same. **The fix, in shape:** add an `aria-label` carrying the
item's name (new keys like `common.table.editItem` with `{name}`, in both
catalogues). Pairs naturally with TD-118's move to icon buttons.

**Resolution:** Added `common.table.editItem`/`deleteItem` (`{name}`) to both
catalogues, an `ariaLabel` prop on `ModalButton` (falls back to no
`aria-label`, i.e. `buttonLabel` stays the accessible name, when omitted),
and wired it from `EntityList` (edit) and `DeleteButton` (delete). Unit
tests added/extended in `ModalButton.test.tsx`, `DeleteButton.test.tsx` and
`EntityList.test.tsx`. Checked every e2e spec that locates these buttons by
`getByRole('button', { name: messages.common.table.edit | form.delete })`
(all row-scoped, e.g. via `rowFor(...)`) against Playwright's actual name
matching (`queryRole` in `playwright-core`'s `coreBundle.js`): without
`exact`, `name` matches case-insensitively as a **substring**, so
"Modifica" still matches the new "Modifica Fireball" — no spec needed
updating. `pnpm test:e2e` itself was not run (per the working brief, to
keep :3000 free for parallel agents), so this is a static read of the
matching logic, not an executed confirmation.

### TD-137 ✅ No `nav` landmark around the sidebar — **DONE (2026-09-17)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-09-17, accessibility review (WCAG 1.3.1)

No page has a `<nav>` or `<header>`: the sidebar (`app/ui/dashboard/sidenav.tsx:12`)
and the layout columns (`app/[locale]/dashboard/[system]/layout.tsx:19-23`)
are plain `<div>`s. `<main>` exists. **The fix, in shape:** wrap the nav links
in `<nav aria-label=…>` (a new catalogue key). No visual change.

**Resolution:** `NavLinks` renders a `Fragment` of sibling `<div>`s (each a
flex item alongside the spacer, `LocaleSwitcher` and the sign-out form), so
wrapping only `<NavLinks />` in a `<nav>` would have regrouped those flex
items and changed the sidebar's mobile row layout. Instead, the existing div
that already wraps `NavLinks` + spacer + `LocaleSwitcher` + sign-out became
the `<nav>` itself, keeping its `className` byte-for-byte identical — a tag
swap, not a restructure, so there is no visual change. New catalogue key
`common.nav.sidebarLabel`. Left the layout columns
(`app/[locale]/dashboard/[system]/layout.tsx:19-23`) as plain divs — the TD's
fix, in shape, named only the sidebar's nav links. Unit test added to
`sidenav.test.tsx`.

### TD-138 ✅ The overview skips from `h1` to `h3` — **DONE (2026-09-17)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-09-17, accessibility review (WCAG 1.3.1)

The dashboard overview goes `h1` "Dashboard" → `h3` card titles, with no `h2`.
axe's `heading-order` rule is tagged best-practice, so `e2e/a11y.spec.ts`'s tag
filter does not catch it. **The fix, in shape:** make the card titles `h2`
(`app/ui/dashboard/cards.tsx`). Consider adding `best-practice` to the a11y
spec's tags once this is clean.

**Resolution:** Card titles are now `<h2>` (`CardWrapper`/`Card` is only
used on the overview page, so there is no other heading to reconcile
against). Unit test added to `cards.test.tsx`. **Did not** add
`best-practice` to `e2e/a11y.spec.ts`'s axe tag list: that tag pulls in
every best-practice rule (`landmark-unique`, `region`,
`page-has-heading-one`, ...) across all eleven scanned pages plus the
campaign/adventure and dialog-scoped scans, not just `heading-order`, and
this change could not run `pnpm test:e2e` to confirm the rest of the app is
clean under it (kept out of the working loop deliberately, to leave :3000
free for other agents running in parallel). Left for whoever can run the
full e2e suite and check.

### TD-139 ✅ Pagination doesn't mark the current page — **DONE (2026-09-17)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-09-17, accessibility review (WCAG 4.1.2)

The active page in `app/ui/components/pagination.tsx:86-96` is a `<div>` with a
blue background and no `aria-current`. **The fix, in shape:**
`aria-current={isActive ? "page" : undefined}`, with a unit test.

**Resolution:** Added `aria-current={isActive ? "page" : undefined}` to
`PaginationNumber`'s active/ellipsis `<div>` branch — only the truly active
page gets `"page"`; the ellipsis (same branch, `position === "middle"`) gets
`undefined`. Unit tests added to `pagination.test.tsx`.

Not covered by this review: `/campaign/2`'s scene editors and the
assign-location modal did not finish loading during the pass. Check both in a
follow-up.

### TD-140 ✅ Delete wording differs between a place's trigger and its confirmation, and deleting a landmark asks nothing — **DONE (2026-09-18)**

**Severity:** 🟡 Medium · **Effort:** S · **Found:** 2026-09-17, UX copy review

- `geography.popover.delete` is "Rimuovi definitivamente" / "Remove
  permanently", but the confirmation it opens asks "Eliminare «{title}»?" /
  "Delete "{title}"?". The trigger and its confirmation use different verbs.
- That confirmation (`geography.deletePlace.*`) never says the action can't be
  undone, although it cascades to children, NPCs and deities, while the simpler
  `common.deleteButton.confirmDescription` does say so.
- `geography.popover.deleteLandmark` ("Elimina" / "Delete") deletes a landmark
  with no confirmation (`usePOIManager.ts:596-608`). `PlacePopover.tsx:94`
  records this as the existing, unconfirmed behaviour SPEC T7 reused, so it
  may be deliberate.

**The fix, in shape:** use one verb for trigger and confirmation, and add the
"can't be undone" line to `deletePlace`. **Decision needed from the DM:** should
deleting a landmark confirm first? If yes, that is a behaviour change with its
own test, not a copy fix.

**Resolution (copy part):** `geography.popover.delete` changed from "Rimuovi
definitivamente" / "Remove permanently" to "Elimina definitivamente" / "Delete
permanently", matching the "Elimina"/"Delete" verb `deletePlace.confirm`,
`popover.deleteLandmark` and `common.deleteButton` already use — the
confirmation's own title (`confirmTitle`, "Eliminare «{title}»?") already used
that verb, so only the trigger needed to change. Added
`geography.deletePlace.confirmDescription` ("Questa operazione non può essere
annullata." / "This operation can't be undone.") to both catalogues, wired
into `DeletePlaceButton.tsx` via `Modal`'s existing `description` prop.
**Checked what actually cascades before wording it** (`app/lib/data/maps/deletePlace.ts`):
deleting a place does **not** delete the places, NPCs or deities inside it —
direct children (zones, landmarks) reparent to the deleted place's own
parent and lose their position, and directly-assigned NPCs/deities lose their
position (or reparent, if the assignment was via a landmark that moved up).
Only the place itself is actually deleted. The original TD item's "cascades to
children, NPCs and deities" was therefore imprecise; `confirmDescription`
says only that the deletion itself can't be undone, and the existing
`placesImpact`/`npcsImpact`/`deitiesImpact` lines (already accurate) continue
to carry the reparenting/position-loss detail. Comments and test names in
`PlacePopover.tsx`, `WorldMap.tsx`, `PlacePopover.test.tsx`, `a11y.spec.ts`,
`map-unplace.spec.ts` and `map-place-url.spec.ts` that quoted the old trigger
text were updated to match; the e2e assertions themselves read the trigger
label from the message catalogue already, so none needed a logic change.
**Left open, deliberately:** whether deleting a landmark should confirm first
is a DM product decision, not a copy fix — `popover.deleteLandmark` is
unchanged and still deletes with no confirmation.

**Resolution (landmark confirm):** The DM decided (2026-09-18): yes, ask
first. `PlacePopover.tsx`'s "Elimina" button for a landmark no longer calls
`onDeleteLandmark` directly — it opens a new confirmation `Modal` (own local
state, `isDeleteLandmarkConfirmOpen`), the same Cancel/Confirm shape
`DeletePlaceButton` and TD-123's clear-all use, minus the impact fetch: a
landmark is a leaf, nothing reparents when it's gone, so there is nothing to
compute. `onDeleteLandmark(poi)` (still `usePOIManager.deletePOI`'s
synchronous, optimistic delete — that mechanism itself is unchanged) only
fires from the dialog's own confirm button. Added
`geography.popover.deleteLandmarkConfirm` (`title`/`description`/`cancel`/
`confirm`) to both catalogues — verb "Elimina"/"Delete", title "Eliminare
«{title}»?"/`Delete "{title}"?`, and the same "can't be undone" line
`deletePlace.confirmDescription` uses. Updated the stale `onDeleteLandmark`
prop comment (previously "the existing, unconfirmed ... deleting and
re-creating a landmark is cheap") and the button's own inline comment in
`PlacePopover.tsx` to record the reversal and cite this item.

Tests: `PlacePopover.test.tsx`'s old single "deletes without confirmation"
test replaced with two — clicking "Elimina" opens the dialog without calling
`onDeleteLandmark`, and cancelling likewise never calls it (asserted on the
callback, not on immediate DOM removal, matching how
`DeletePlaceButton.test.tsx` handles the same `Modal`'s exit animation);
confirming calls `onDeleteLandmark` with the clicked landmark. Every e2e spec
that deletes a landmark through the popover now clicks the confirm button
first, reading its label from the catalogue:
`e2e/map-landmark-popover.spec.ts` (both landmark-delete sites),
`e2e/map-place-unplaced-landmark.spec.ts`, and `e2e/map-keyboard.spec.ts`
(keyboard path — presses Enter on the confirm button too, same as the
trigger). `e2e/a11y.spec.ts`'s popover scan only covers the zone variant
already (documented there as deliberate) so needed no change.

### TD-141 ✅ English words left in Italian copy beyond TD-120 — **DONE (2026-09-17)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-09-17, UX copy review

- `spells.subclasses.druidoTerra` / `druidoLuna`: "Druido - Circle della
  Terra" / "Circle della Luna". This looks like TD-33's `Circolo` → `Circle`
  identifier rename leaking into catalogue values. Use "Circolo della …".
- `campaign.emptyState.description` and `adventure.ladder.emptyMessage` say
  "la ladder". Use "la scaletta" (the section itself is already titled
  "Avventure").

**Resolution:** Both fixed as specified in `messages/it.json` — "Circolo della
Terra" / "Circolo della Luna", and "la scaletta" in both
`campaign.emptyState.description` and `adventure.ladder.emptyMessage`. English
catalogue was already correct and untouched.

### TD-142 ✅ Title Case in Italian form titles and buttons — **DONE (2026-09-17)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-09-17, UX copy review

`spells.form.*` and `spells.page.*` capitalise the noun ("Crea nuovo
Incantesimo", "Nessun Incantesimo trovato"), and `deities.form.*` does the same
("Modifica Divinità"), while `deities.page.*`, `magicItems`, `treasure` and
`factions` already use sentence case. **The fix, in shape:** lowercase the two
outliers. A catalogue test that flags mid-string capitals in `it.json`'s
`form.*Title`/`*Button` values would keep them that way.

**Resolution:** Lowercased the noun in `spells.form.*`, `spells.page.newItemButton`,
`spells.page.emptyMessage` and `deities.form.*` in `messages/it.json`. Added
`messages/messages.test.ts`'s "form.\*Title/\*Button values use sentence case,
not Title Case" test: it walks every `it.json` key whose path has a `form`
segment and ends `Title`/`Button`, and fails if any word after the first is
Title Case (a leading capital followed by a lowercase letter) — an all-caps
acronym like "PNG" (`npc.form.createTitle`: "Crea nuovo PNG") passes, since its
second letter is uppercase too, not lowercase.

### TD-143 ✅ NPCs are called "PNG" on the card and "Personaggi conosciuti" on the page it opens — **DONE (2026-09-17)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-09-17, UX copy review

The overview card `common.cards.npc` reads "PNG" and links to `/npc`, whose
title (`npc.page.title`) and nav entry (`common.nav.npc`) read "Personaggi
conosciuti". `npc.page.searchPlaceholder` is "Cerca png...", lowercase, while
every button keeps "PNG". **The fix, in shape:** the card uses the nav label,
and the placeholder becomes "Cerca PNG...".

**Resolution:** `messages/it.json`'s `common.cards.npc` now reads "Personaggi
conosciuti" (matching `common.nav.npc`; English was already "NPCs" in both),
and `npc.page.searchPlaceholder` is "Cerca PNG...". Catalogue-only change —
`common.cards` is also `CrossEntitySearchResults.tsx`'s heading namespace, so
the NPC group heading in cross-entity search results now reads "Personaggi
conosciuti (N)" too, a deliberate, consistent side effect of sharing the key
rather than a second copy to keep in sync.

### TD-144 ✅ `loot.checkOff.label` means different things in it and en — **DONE (2026-09-18)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-09-17, UX copy review

Italian "Trovato" (found) vs English "Taken". The scene and creature check-offs
agree ("Assegnato" / "Awarded"). **Decision needed from the DM:** which one the
check-off means. "Trovato"/"Found" matches `budget.columns.found`; "Preso"/
"Taken" is the alternative.

**Resolution:** The DM chose "Taken" (2026-09-18). `messages/it.json`'s
`loot.checkOff.label` changed from "Trovato" to "Preso"; `en.json`'s "Taken"
was already correct and untouched. `budget.columns.found` ("Trovato"/"Found")
is a different concept — the budget panel's own "found vs missed" columns,
unrelated to the per-row check-off — and was left as is, per the task's own
scope note. Checked for other uses of the old "Trovato" value tied to this
check-off: `CheckOffControl.tsx` reads its `label` prop generically (no
hardcoded copy), `CheckOffControl.test.tsx` passes `"Trovato"` as an arbitrary
placeholder label in two tests unrelated to the loot catalogue key — the
component doesn't care what the label text is, so nothing there asserts on
loot's specific meaning and no test needed to change. No e2e spec references
loot's check-off copy. The underlying action is already named
`setLootTaken`, consistent with the "Taken" reading.

### TD-145 ✅ Shared error messages don't say what to do next — **DONE (2026-09-17)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-09-17, UX copy review

`common.deleteButton.deleteFailed` ("Errore durante la cancellazione"),
`common.deleteButton.networkFailed` ("Errore di rete") and
`common.checkOff.failed` ("Aggiornamento non riuscito") stop there, while
almost every `geography.*.errors.*` message ends with "Riprova." / "Try
again." **The fix, in shape:** add the same ending in both catalogues
("Eliminazione non riuscita. Riprova." / "Delete failed. Try again.", and so
on). Note TD-125 reuses `deleteFailed` for reorder failures; fix that there.

**Resolution:** In both catalogues: `deleteFailed` → "Eliminazione non
riuscita. Riprova." / "Delete failed. Try again."; `networkFailed` → "Errore
di rete. Riprova." / "Network error. Try again."; `checkOff.failed` →
"Aggiornamento non riuscito. Riprova." / "Update failed. Try again." Left
undone, as noted here already: `deleteFailed`'s reuse for reorder failures
(a wrong-domain message, "delete" for a reorder) is TD-125's fix, not this
one's — a reorder-specific message key is a new key, out of TD-145's
copy-only scope.

### TD-146 ✅ The "Collega personaggio" dialog's two selects have no accessible label, and hardcode "NPC"/"Deity" — **DONE (2026-09-19)**

**Severity:** 🟡 Medium · **Effort:** S · **Found:** 2026-09-19, SPEC-020 T6

`AttachEntityButton` (`app/ui/geography/AttachEntityButton.tsx`, opened from
`PlacePopover`'s "Collega personaggio") renders two native `<select>`s — a
type picker, then the entity list once a type is chosen — with no `<label>`
or `aria-label` on either, so a screen reader announces them by role alone.
The type select's own options came from `LINKABLE_ENTITY_TYPES`
(`app/modules/maps/constants/linkable-entities.ts`), which hardcoded
`label: "NPC"` / `label: "Deity"` — English text shown regardless of locale,
in violation of the "no new hardcoded UI strings" rule.

**Resolution:** Both selects now have a visible `<label htmlFor>` (`useId`
for the pairing, matching `WorldDateInput`'s pattern), reading two new keys
in both catalogues: `geography.attachEntity.typeLabel` /
`.entityLabel`("Tipo di personaggio"/"Personaggio",
"Character type"/"Character"). `LinkableEntityTypeConfig.label` was renamed
to `labelKey`, following `POICategoryConfig`'s existing convention — each
entry now points at its own domain's already-existing `itemSingular`
catalogue key (`npc.page.itemSingular`, `deities.page.itemSingular`) rather
than restating "NPC"/"Deity" as a new string, resolved through a
namespace-less `useTranslations()` the same way `ZoneEditPanel` resolves a
`PageMeta.labelKey` alongside its own panel copy (ADR-0011). While
auditing the dialog for other hardcoded copy, the entity select's loading
placeholder (a bare `"…"` literal) was replaced with the existing
`common.loading` key. Covered by nine cases in
`AttachEntityButton.test.tsx` (both selects' accessible names, the
type options' resolved label text, and the loading key replacing the
ellipsis) and a new e2e case in `e2e/a11y.spec.ts` scanning the dialog in
its opened state via the `world-setup` project's `chromium` run. Nothing
was left undone.

### TD-133 ✅ The map has no keyboard path to create a place or open an existing one — **DONE (keyboard entry points 2026-09-17; typed coordinates 2026-09-22)**

**Severity:** 🟠 High · **Effort:** L · **Found:** 2026-09-17, accessibility review (WCAG 2.1.1)

On `/geography`, "Aggiungi luogo" opens only on right-click:
`useMapContextMenu.ts:158` listens only to Leaflet's `contextmenu` mouse event.
The POI panel's "Add" button doesn't help: until a location is set, its form
offers only "Click to select location on map" (`MapPOIPanel.tsx:673-696`),
with no fields for typing coordinates. Existing markers are `L.divIcon` `<div>`s
with no `tabIndex` (`useNavigableChildren.ts:249-252`), so Tab never reaches
them. A keyboard-only user can neither add a place nor open one.
**The fix, in shape:** add a Tab-reachable "new place here" entry point (at the
map centre, or via Shift+F10 / the context-menu key); let coordinates be typed
before any click; give markers `tabIndex=0` and an Enter/Space handler that
opens the same popover a click does. Because this touches SPEC-level
interaction, it may need a short spec. **Related:** TD-15, TD-123.

**Resolution:** The finding's marker half was partly wrong: Leaflet 1.9's
`keyboard` option (default `true`) already gives a marker's icon
`tabindex="0"` and `role="button"`. What was missing was a name and an action —
Leaflet only answers Enter through `bindPopup`, and these markers have none.
`app/modules/maps/lib/utils/keyboardActivation.ts` fills that: it sets
`aria-label` to the place/landmark title and runs the click callback on
Enter/Space through Leaflet's own `keydown` dispatch (no second DOM listener).
`useNavigableChildren` uses it for pins _and_ SPEC-009 area rectangles (which it
also makes focusable), `usePOIManager` for landmarks (same server-id guard as the
click); the emoji inside each icon is `aria-hidden`. `useMapContextMenu` now
opens the menu at the map's centre on ContextMenu or Shift+F10 while the map
container itself has focus, swallows the browser's own `contextmenu` echo of that
press, and advertises the keys with `aria-keyshortcuts`. `MapContextMenu` focuses
its first enabled entry on open, moves with Arrow/Home/End, and on close (Escape
already closed it) returns focus to where it was unless something else took it.
A keyboard activation also hands the activated element to `onPlaceClick` /
`onPOIClick` (a click passes nothing — a mouse click focuses the marker too, so
`document.activeElement` cannot tell them apart); `usePlacePopover` keeps it as
`returnFocusTo`, and `PlacePopover` then moves focus to its first action
("Collega personaggio", not the close button) and, on close — Escape already
closed it — returns focus to the marker unless an action moved focus elsewhere
(e.g. into the edit panel). A click-opened popover leaves focus alone.
No new copy. Tests: unit tests for each piece, and `e2e/map-keyboard.spec.ts`
(Shift+F10 → Aggiungi luogo → Tab to the new marker → Enter opens its popover
with focus on its first action → Escape returns focus to the marker).
**Closed 2026-09-22 by [SPEC-025](./specs/025-typed-coordinates.md)**: the place
form now carries two labelled fields holding the position as a percentage of the
map image, across and down, so the map's centre is no longer the only position a
keyboard can choose. The stored pair is unchanged — the percentage is the form's
view of it. The spec's §11 records one thing this write-up had wrong: the panel
did already render raw `lat`/`lng` inputs once a click had set a position, so
what was missing was the empty state, the labels and the validation.

---

## Closed after the sweep — TD-147 onward

### TD-147 ✅ Deleting a landmark with an entity assigned to it fails in the database — **DONE (2026-09-30)**

**Severity:** 🟠 High · **Effort:** S · **Found:** 2026-09-24, while implementing SPEC-023

`npc.poiId` and `deities.poiId` are `onDelete: Restrict`
(`20260808170000_add_zone_table_and_entity_location_fks`), and `deletePoi`
deletes the row with a single `prisma.poi.delete` — nothing detaches the
entities first. So deleting a landmark that an NPC or a deity is assigned to
raises a foreign-key error from Postgres. `usePOIManager.removeFromMap`
catches it, puts the marker back and shows `poiDeleteFailed`, so nothing is
corrupted and nothing is silently lost — but the DM is told "could not
delete" with no way to find out why, and no way forward short of finding
every entity assigned there and detaching it by hand.

`deletePlace` has the answer for the other table already (SPEC-010 rule 3):
the deletion is a transaction that first rewrites the rows pointing at what
is about to go. The landmark equivalent is the same shape, but **which**
rewrite is a product decision the DM has to make, and that is why this is
filed rather than fixed:

- **`zoneId` kept, `poiId` cleared** — the entity falls back to the
  enclosing place, exactly as a child falls back to the grandparent. Keeps
  ADR-0010's invariant trivially, and nothing needs inventing.
- **Both cleared** — the entity loses its location outright, as it does when
  the _place_ it was assigned to directly is deleted.

**Fix:** decide the above, then make `deletePoi` a transaction that performs
it before the delete, with a test per branch. Then SPEC-023's landmark
dialog can state the count the way the place dialog does — the reason it
says nothing about entities today is that there is no honest sentence to
write (`RemoveLandmarkDialog`'s docblock records this).

**Do not "fix" it by switching the foreign keys to `SET NULL`.** SPEC-010 §6
settled that for these same columns: `Restrict` is what makes an accidental
detach impossible to perform silently, and the application layer is where
the rewrite belongs, in one transaction, where it can be counted first.

**Resolution:** the DM chose the first option on 2026-09-30, and `deletePoi`
now performs it.

- **Decision: `zoneId` kept, `poiId` cleared.** An NPC or deity assigned to
  a deleted landmark stays in the place that enclosed it. ADR-0010's
  `zoneId = poi.zoneId` invariant binds only while `poiId` is set, so nothing
  else has to be rewritten.
- **Fix.** `deletePoi` runs one `prisma.$transaction`: `npc.updateMany` and
  `deities.updateMany` set `poiId` to `null` where it is the landmark's id,
  and the `poi.delete` runs last. The foreign keys stay `Restrict`. A `P2025`
  from the delete is now reported as `NotFoundError`, the same way
  `deletePlace` handles two deletes racing.
- **Not done here, by the DM's choice:** the landmark dialog still states no
  count. That is a separate change, recorded under SPEC-023's entry in
  `docs/ROADMAP.md`. Its delete copy ("drags nothing down with it") stays
  true: nothing but the landmark is deleted.
- **Verified.** `deletePoi.test.ts` has a test per table (NPCs, deities),
  one for the order inside the single transaction, and one each for the race
  and a generic failure; five of its seven tests failed before the change.
  `e2e/map-landmark-popover.spec.ts` gained the regression against a real
  Postgres: it attaches an NPC to a new landmark through the popover,
  deletes the landmark, reloads the map, and checks that the NPC's row names
  neither the landmark nor "Sconosciuta". The reload is needed because the
  marker disappears optimistically. Run against the old `deletePoi`, the
  test failed on Postgres's foreign-key error, with the landmark still on the
  map after the reload.

### TD-148 ✅ `pnpm typecheck` fails after an E2E run on a half-written `.next/dev/types` file — **DONE (2026-09-30)**

**Severity:** 🟡 Medium · **Effort:** S · **Found:** 2026-09-30, first run of `scripts/cloud-setup.sh` in a cloud container

`tsconfig.json` includes `.next/dev/types/**/*.ts`, which `next dev` writes,
and `pnpm test:e2e` starts `next dev`. In two of four single-spec E2E runs
(`map.spec.ts`, `map-unplace.spec.ts`), the dev server left one of those
files corrupt: once `validator.ts` — a line fragment (`n/domains/layout.tsx`)
followed by a repeated tail, consistent with a shorter write landing over a
longer one without truncating it — and once `routes.d.ts`, with 91 syntax
errors. `pnpm typecheck` then fails on generated code rather than on the
repo's, and does not heal it: `next typegen` rewrites `.next/types`, not
`.next/dev/types`.

**Workaround:** `rm -rf .next/dev/types` while no dev server is running; the
next `pnpm dev` regenerates it. Seen only in a cloud container so far;
whether a local run does the same is unverified.

**Fix:** find out whether Playwright's teardown kills the dev server
mid-write or two writes race inside one process, then choose between having
`typecheck` clear or skip `.next/dev/types` and reporting it upstream. Not
fixed where it was found: that change was the cloud setup script, and this
is neither in the script nor known to be cloud-specific.

**Resolution:** two writes race inside one process, and `pnpm typecheck` no
longer reads `.next/dev`.

- **Cause: a race in `next dev`'s startup, not Playwright's teardown.** A
  `--require` preload logged every write to `.next/dev/types` (pid, start,
  end, length) across four `map.spec.ts` runs. Every write came from the one
  `start-server.js` process within about three seconds of boot, and none
  after the first test worker started, so the teardown's kill never lands
  mid-write. The writer is the Watchpack `aggregated` listener in
  `next/dist/server/lib/router-utils/setup-dev-bundler.js`. It is `async`,
  and nothing serialises it. The initial scan fires several aggregations as
  it discovers the app tree, and each one regenerates `routes.d.ts` and
  `validator.ts` from what it has seen so far (`validator.ts` grew through
  2, 8.6, 17, 26 and 30 KB). In three of the four runs, two
  `fs.promises.writeFile` calls to the same file were in flight at once, with
  different lengths. `writeFile` truncates when it opens and writes later.
  So when both calls open before either writes, and the shorter write lands
  last, the file ends up as the shorter content followed by the longer one's
  tail: the `validator.ts` shape above. Nothing repairs the file: the
  listener runs again only when a watched source file changes, and an E2E
  run changes none. None of the four traced runs ended corrupt, which fits a
  race. It is not specific to E2E or the cloud; any `next dev` start can do
  it.
- **Upstream.** `next@16.3.7`, the latest release on 2026-09-30, has the
  same code. `16.4.0-canary.53` now skips aggregations that fire before every
  initial page file has been seen. That removes the partial passes that
  produced the differing contents, but the listener is still unserialised.
  No report filed; re-check when 16.4 ships.
- **Fix: skip, not clear.** `pnpm typecheck` runs `tsc` on the new
  `tsconfig.typecheck.json`, which extends `tsconfig.json` and excludes
  `.next/dev`. That is what `next build`'s own type check does:
  `next/dist/lib/typescript/runTypeCheck.js` filters `.next/dev/types` out
  "to prevent stale dev types from causing errors". Nothing is lost.
  `next typegen` has just written the same four files to `.next/types`, and
  points `next-env.d.ts` at them. They are identical to the dev copies, apart
  from one extra `../` in the validator's import paths for the deeper
  directory.
- **Rejected.** Dropping the glob from `tsconfig.json`: `next dev` re-adds it
  on every start (`writeConfigurationDefaults`), and the editor wants it while
  a dev server runs. Clearing `.next/dev/types` in the script: it works,
  since `tsc` ignores a side-effect import of a missing file, but it deletes
  a running dev server's output to do what a filter does without side
  effects.
- **Verified.** `tsconfig.typecheck.test.ts` parses both projects in a temp
  dir with a half-written `.next/dev/types/validator.ts` planted, and checks
  four things. The typecheck project has no syntax errors and no `.next/dev`
  file. It still reads `.next/types`. It is the project the script runs.
  `tsconfig.json`, by contrast, does hit the error. With the fix reverted,
  the first and third checks fail. On the real checkout, with the observed
  corruption planted in `.next/dev/types/validator.ts`, `pnpm exec tsc --noEmit`
  reports 3 errors and `pnpm typecheck` passes.
- **Left as is.** A bare `pnpm exec tsc --noEmit`, and the editor, still read
  `.next/dev/types` through `tsconfig.json`. Saving any file under `app/`
  while a dev server runs rewrites the files; `rm -rf .next/dev/types` with
  no dev server running clears them.

### TD-149 ✅ Typing a position into the place form moves no marker — **DONE (2026-09-30)**

**Severity:** 🟡 Medium · **Effort:** M · **Found:** 2026-09-30, while ticking SPEC-025's acceptance criteria, which had all been left empty when it shipped

SPEC-025 §5.2 says the position fields and the map are "two views of one
value": clicking the map fills the fields, and "typing in them moves the
marker". Only the first half was built. While a place is being added,
nothing on the map shows where the typed position is; while one is being
edited, its marker stays where it was until the form is saved. So a DM
typing percentages has no way to see where they point before committing.
§11 records no deviation, and §8's criterion was unchecked. A second
criterion, that an existing place's position shows in the fields when its
edit form opens, had no test: only the add form's prefill was covered.

**Resolution:** the form reports its position and the map draws it.

- **`MapPOIPanel`** takes `onFormPositionChange` and calls it with the
  stored pair its open add/edit form holds. It reads the pair, not the
  draft, so a half-typed `63.` leaves the marker at the last usable
  position, following the same rule the pair does. It calls it with `null`
  while the form holds no position, while it places an area (the drawn
  rectangle already shows where that goes), and once the form gives way to
  the list.
- **`useFormPositionMarker`** (`app/ui/geography/hooks/`) draws the position
  as a dashed ring, in Tailwind classes inside the `divIcon`'s HTML
  (`CLAUDE.md` rule 8). It is not interactive, not focusable, and hidden
  from assistive technology, because the fields already announce the value
  and a second tab stop would only repeat it. It is recreated on each change
  rather than moved: the dynamic `import("leaflet")` would otherwise race
  the creation it updates. `WorldMap` holds the position in state and wires
  the two together.
- **Verified.** The hook has five tests: nothing drawn for `null`, drawn
  non-interactive, moved on change, removed on `null` and on unmount. The
  panel has five tests for the callback, which failed before the change, and
  one for the edit prefill, which already held. In
  `e2e/map-keyboard.spec.ts`, the typed-coordinates test now checks that the
  provisional marker exists, that it moves up when "Dall'alto" drops from 70
  to 30, and that it is gone once the place is saved. It failed without the
  `WorldMap` wiring. `e2e/a11y.spec.ts` stays 32/32.

### TD-150 ✅ The map panel's kind select shows raw ids in both locales — **DONE (2026-09-30)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-09-30, while adding place-type labels for SPEC-026

`MapPOIPanel`'s "Tipo" select rendered each option as its id — `region`,
`plane`, `city`, `dungeon`, `poi` — in Italian and English alike. It was a
hardcoded UI string that TD-21's bilingual pass missed, because the text was
the value itself and not a literal in the JSX.

**Resolution:** the options read `geography.placeKinds.<kind>`, the same
catalogue labels SPEC-026's create-a-place dialog uses, added in the same
change. `MapPOIPanel.test.tsx` checks every option's label and failed before the
fix.

### TD-151 ✅ `map-move-between-maps.spec.ts` fails on a fresh database and a cold server — **DONE (2026-10-01)**

**Severity:** 🟡 Medium · **Effort:** S · **Found:** 2026-10-01, red on three PRs in a row (SPEC-028 T3, SPEC-029 T3/T4) and on `main` locally

The spec failed in two ways, neither in the code it tests:

- **A stale count.** `addRegion` counted the navigable markers before
  saving and waited for one more. Entering a map is a client navigation,
  after which `waitForLoadState("networkidle")` returns at once, so only a
  fixed 300 ms stood between the click and the count; when the new map's
  markers had not loaded yet, the count was the parent's. Saving then
  showed the new map's real markers, one fewer than expected (`Expected: 2,
Received: 1`, the call log reading 0 elements, then 1). It reproduced on
  every attempt on CI and on a fresh local database run in CI's order; a
  long-lived local database, with a different number of markers on the
  root, mostly hid it.
- **Timeout.** Warm, the walk takes about 20 s; on a server still
  compiling, the first run took 30–35 s, over Playwright's default 30 s.

A first fix assumed the save itself was lost, to a Fast Refresh fired by a
route's first compile (a trace did show one mid-test), and warmed the image
routes in `world.setup.ts`. The fresh-database trace disproved it: both
saves before the failure reached the server and the third region was never
attempted. The warm-up was dropped, not shipped.

**Resolution:** regions are reached by name. Since TD-133 a navigable
marker is a `role="button"` named by its place's title, so the spec waits
for the new region's own marker, clicks markers by name rather than by an
index taken from a count, and treats the page's `<h1>` naming the place as
arrival. The spec's budget is 90 s. Verified on a fresh database in CI's
order, where the old spec failed.

### TD-152 ✅ The map specs right-click a still-moving map, and `map-place-repositioning.spec.ts` reloads before the drag saves — **DONE (2026-10-01)**

**Severity:** 🟡 Medium · **Effort:** S · **Found:** 2026-10-01, red on the docs-only SPEC-031 PR, whose diff touches no code, then on this item's own PR

Two failures, neither in the code the specs test:

- **A refused save.** `map-place-repositioning.spec.ts`'s first attempt
  timed out reading the new row's coordinates (line 98). The page snapshot,
  reproduced locally on a cold dev server and again under 6× CPU
  throttling, shows why: the place form held `-22.6` (then `-6.6`) % from
  the top, flagged invalid, so the save was refused and no row appeared.
  This item's own PR then went red on `map-poi-crud.spec.ts` the same way,
  three attempts in three (`-3.7` %), and that spec failed one run in three
  locally, warm and unthrottled. A probe sampling the map every 20ms found
  the cause: the map pane pans ~380px down and back on its own for ~500ms
  after `.leaflet-container` turns visible (TD-153), and every map spec
  right-clicks a fixed pixel, so a right-click inside that window lands
  above the image.
- **A lost save.** `map-place-repositioning`'s retry failed the final
  comparison (line 178): after the reload the row still held the creation
  point. The drag's optimistic move lands at once, while `updatePoi` is
  queued behind the create; the spec reloaded straight after the
  optimistic assertion, which aborts a save still in flight. Inferred from
  the code and the failure, not reproduced locally.

**Resolution:** `e2e/helpers/mapContextMenu.ts` gained `waitForSettledMap`
— the map pane's transform and the image layer's box unchanged across
three reads 150ms apart — and both `openContextMenu` and
`chooseFromContextMenu` call it before the first right-click, so every spec
that uses them waits for a still map. `map-place-repositioning` also waits
for the drag's own `updatePoi` response (a Server Action POST carrying an
`id` and a `lat` but no `title`, unlike the create) before reloading, and
for the saved row to be visible, so a refused save fails in seconds rather
than at the test timeout; its budget is 60 s. Under 6× CPU throttling the
old repositioning spec failed one run in three exactly as on CI and the new
one passed eight in eight. The app-side pan is TD-153, left open: the wait
is right whatever moves the map.

### TD-153 ✅ The map pans ~380px down and back on its own for ~500ms on load — **DONE (2026-10-12)**

**Severity:** 🟢 Low · **Effort:** S · **Found:** 2026-10-01, while diagnosing TD-152

Opening `/dashboard/dnd5e/geography` on the E2E world, the map pane's
`transform` was sampled every 20ms from the moment `.leaflet-container` is
visible: it slides from 0 to ~381px down, then back to 0, over ~500ms, with
the container's size unchanged throughout — on every load, throttled or
not. The DM sees the image drop and spring back each time a map opens, and
a right-click inside that half-second lands on a moving map (TD-152's
failures were exactly that).

Not yet traced. Nothing in `app/` calls an animated pan at mount
(`useMapImageOverlay`'s framing is `animate: false`); the shape — out and
back — suggests Leaflet's own `panInsideMaxBounds` on a `moveend`, animated
by default, reacting to an earlier view change (the vendored `LeafletMap`'s
delayed `invalidateSize`, or the interim view landing partly outside the
bounds it then sets). Reproduce with a `page.evaluate` sampling loop like
TD-152's, find the first `movestart`'s stack, and fix it there. The E2E
helpers' `waitForSettledMap` stays either way: a test should not right-click
a map that is still moving, whatever moves it.

**Resolution (2026-10-12):** traced, not guessed. A probe over the map pane's
`style` (a `Proxy` handed out by an `addInitScript`, logging the stack of every
`transform` write) put the cause in `useMapImageOverlay`, not in the vendored
`LeafletMap`: the interim framing called `map.setMaxBounds(bounds)` _before_
`map.setView(initialView, initialZoom, { animate: false })`. On a loaded map
`setMaxBounds` pulls the centre inside the new bounds at once, and does it with
an _animated_ pan — from the construction-time centre, which is outside them.
The non-animated `setView` that followed stops that slide, and the stop fires
`moveend`; `setMaxBounds` had installed a `moveend` hook, which re-enforced the
bounds from the same stale centre and started a second slide that the
`_resetView` after it did not stop. The pane ran 0 → 381px for ~250ms and then
the hook's own enforcement pulled it back for ~250ms. The `load` re-fit had the
same order (`setMaxBounds(fittedBounds)` then `fitBounds`), and a second map
opened on the same Leaflet instance would also have had its framing clamped to
the first one's bounds.

The fix is one local helper, `frameThenRestrict`: lift the old restriction
(empty bounds clear it, and remove its `moveend` hook), set the view, then set
the new bounds, when the centre is already inside them. Both sites use it. The
probe's second run shows the pane written only by the three unanimated
`_resetView` calls and never leaving `translate3d(0,0,0)`.

`useMapImageOverlay.framing.test.ts` is the regression test, against real
Leaflet with a faked container size (jsdom has no layout, and Leaflet only
animates a pan that fits in the container): it fails on the old order with
animated `panBy` calls on both the interim framing and the re-fit, and passes
now. The mock-based `useMapImageOverlay.test.ts` could not see this, because
the behaviour lives in what Leaflet does with the bounds, not in which calls
the hook makes. `waitForSettledMap` stays, as the item said it should: a spec
should not right-click a map that is still moving, whatever moves it.

### TD-154 ✅ The seed ships Italian rulebook prose for eight SRD records — **DONE (2026-10-15)**

**Severity:** 🟠 High · **Effort:** S · **Found:** 2026-09-11 as finding 1 of
[`docs/domain/licensing.md`](./domain/licensing.md) §6; filed in the register 2026-10-15, while
rewriting `README.md`, because nothing had carried it there and the README was about to claim the
opposite.

**(original)** `app/seed/initial-data/spells.ts` holds four SRD spells (Aiuto, Bacche Benefiche,
Caduta Morbida, Dardo Incantato) and `magicitems.ts` four SRD items (Anello di Rigenerazione,
Bacchetta dei Segreti, Cintura della Forza dei Giganti, Difensiva) whose descriptions are the
Italian _Player's Handbook_ / _Dungeon Master's Guide_ translation — not the CC-licensed Italian
SRD, which is a different translation of overlapping content. That is protected expression in a
public repository, and it was the one place the repo broke its own rule (`CLAUDE.md`: mechanics
restated, never text; `licensing.md` §7 rule 3: rulebook text, official translations included, is
private-database content only). `importLibrary.ts` already documents the rule for the DM's real
library and keeps it gitignored; the seed slipped past because it is small.

**Outcome:** the eight `description` values are invented prose written for this repository. Record
names, every other field and the stored format are unchanged — the values are still sanitised
rich-text HTML fragments (`<p>…</p>\n`, per [ADR-0016](./adr/0016-formatted-text-as-sanitised-html.md)), the
Cintura keeps its three-paragraph shape with the `<br />`-separated table, and the prose is Italian
of roughly the original length, so the seeded pages still look populated. Each file opens with a
comment saying the prose is invented and why, pointing at `licensing.md` §7 rule 3 and at
`importLibrary.ts` for the same rule applied to the real library.

**Ten values, not eight.** The item (and the finding behind it) counted only `description`. Two
`upcast` values — Aiuto's and Dardo Incantato's — are the same translation's "ai livelli superiori"
paragraph, and `upcast` is a `RichText` field like `description`
([`SpellsMeta.ts`](../app/lib/config/spells/SpellsMeta.ts)). Leaving them would have left rulebook
prose under `app/seed/` while the register called the item closed, so both were replaced in the
same change. They keep their existing unwrapped-string shape rather than gaining `<p>` tags: the
brief was to change the prose and nothing else.

**The chosen fix was the simpler of the two the analysis offered.** The alternative — substituting
the official Italian SRD wording and adding the CC-BY attribution statement — carries a notice
obligation for demo data that exists only to populate a page. Invented prose needs no notice at all
and matches the custom-only rule, so no third-party notice entered the repo. Do not "upgrade" the
seed to real SRD text later without taking that obligation on deliberately.

**No test read the replaced text.** Grepping the eight names and the distinctive description
phrases across `app/**`, `__test__/**` and `e2e/**` found name-only references:
`renderFieldValue.test.ts`, `usePageManager.test.ts`, `fetchFilteredSpells.test.ts` and
`validSpellFixture.ts` use "Aiuto"/"Dardo Incantato" as a name with their own short descriptions,
`pagination.spec.ts` filters on `?nome=Dardo Incantato`, `mobile-viewport.spec.ts` asserts the
"Aiuto" row is visible, and `rich-text.spec.ts` formats a faction it creates itself. Nothing
asserted a seeded description, so the change needed no test edit, and no new test is meaningful
here — the defect was the content of a data file, not behaviour.

**Existing databases do not pick this up.** [`prismaSeed.ts`](../app/seed/prismaSeed.ts) is
idempotent by name (`exists: … findFirst({ where: { name } })` then skip), so `pnpm db:seed` leaves
an already-seeded row's description alone. Both local databases — `my_database` and
`my_database_e2e` — were therefore rewritten directly with a one-off script that read the committed
seed and `updateMany`'d by name, so the stored text matches the file exactly rather than a
hand-copy; the script was not committed. A fresh database gets the new text from the seed. **Any
other checkout still holds the old prose until its rows are rewritten the same way** — the fix is
in the file, not in anybody's existing data.

**`e2e/rich-text.spec.ts` fails in this environment, before and after this change.** Verified by
stashing the two seed files and running it alone on the clean tree: it fails there too, at the
toolbar's `aria-pressed` assertion on one run and in `deleteRow`'s cleanup on another, on a faction
it creates itself. `spells-crud.spec.ts` and `magicitems-crud.spec.ts` pass with the change, alone
and together. Not filed as a new item: it is a local-environment or flake question that CI on a
fresh database answers better, and the `npc` table in `my_database_e2e` holds 24 leftover `E2E%`
rows from earlier sessions, which is the more likely cause.

### TD-155 ✅ Four text colours fail WCAG AA contrast, found by Storybook's axe gate — **DONE (2026-11-05)**

**(original)**
Found 2026-11-05, on the first run of the story tests (ADR-0021). The E2E axe pass (TD-15) never reached any of these, because each one needs a state the specs do not create: a card's value, a toast, a failed sign-in.

| Where                                     | Text on background             | Measured | Story marked `todo`                                   |
| ----------------------------------------- | ------------------------------ | -------- | ----------------------------------------------------- |
| `ItemMeta`, every card's label–value row  | `text-gray-400` on white       | 2.6:1    | `app/ui/components/ItemMeta.stories.tsx` (whole file) |
| `Toaster`: Sonner's `richColors`, success | `#008a2e` on `#ecfdf3`         | 4.25:1   | `app/ui/components/Toaster.stories.tsx` (whole file)  |
| `Toaster`: Sonner's `richColors`, error   | `#e60000` on `#fff0f0`         | 4.34:1   | same                                                  |
| `LoginForm`'s error message               | `text-red-500` on `bg-gray-50` | 3.64:1   | `app/ui/LoginForm.stories.tsx`, `WrongCredentials`    |

The AA floor for normal text is 4.5:1. **Fix:** darker steps (`text-gray-600`, `text-red-700`). For Sonner, either set `toastOptions.classNames` per type or drop `richColors` for the app's own classes. The toast region is excluded from every other story's axe check (`.storybook/preview.tsx`), so the toasts are tracked only in `Toaster.stories.tsx`. **Done when** each story above is back to the default `a11y.test: "error"`, and that file's comment is gone. `ItemMeta` is on every card, so check the change against Phase 5's design-system entry rather than retuning greys one call site at a time (compare TD-112's reverted colours).

**Outcome:** each colour moved to a darker step of the same hue, the plan agreed with the DM before the change:

| Where                      | Was                            | Now                                 | Contrast             |
| -------------------------- | ------------------------------ | ----------------------------------- | -------------------- |
| `ItemMeta`'s value         | `text-gray-400`                | `text-gray-600`                     | 2.6:1 → about 7.6:1  |
| `LoginForm`'s error        | `text-red-500` (text and icon) | `text-red-700`                      | 3.64:1 → about 6.1:1 |
| `Toaster`, success / error | Sonner's `richColors` text     | `text-green-800!` / `text-red-800!` | about 6.8:1 / 7.5:1  |

Sonner keeps `richColors` for the backgrounds and borders. The text goes through `toastOptions.classNames` with Tailwind's important modifier, because Sonner sets `color` with a three-attribute selector (`[data-rich-colors][data-sonner-toast][data-type]`) that a single utility class cannot outrank. The login form's icon moved with its text so the pair stays one colour; at 3.64:1 it already passed the 3:1 floor for non-text.

The three stories are back on `a11y.test: "error"`, so they now fail if any of these drops under 4.5:1 again. Before the change they failed on exactly these four measurements. `Toaster.stories.tsx` also waits for the toast to finish sliding in (`data-mounted`, then an opacity of 1) before axe runs. Sonner animates with a CSS transition that `MotionGlobalConfig.skipAnimations` does not reach, and axe would otherwise measure a half-faded colour. For the same reason the toast region stays excluded from every other story's check (`.storybook/preview.tsx`).

**Not done here:** the grey scale elsewhere. `ItemMeta` was the only grey finding; the ~120 raw colour classes are still Phase 5's design-system question, as TD-112's reverted overrides showed.

> **Correction, 2026-11-05 (TD-157):** the `ItemMeta` row was a false finding, and its fix caused a real one. `ItemMeta` only renders inside `SpellCard` and `DeityCard`, on `bg-slate-800`, never on white. The story measured it on Storybook's default white canvas, where nothing in the app puts it. On the real card, `text-gray-400` was 5.6:1 and `text-gray-600` dropped it to 1.9:1. TD-157 reverted it. The other three rows stand: the login error and the toasts really sit on light backgrounds.

### TD-157 ✅ Card values (`ItemMeta`) fail contrast on the dark card — **DONE (2026-11-05)**

**(original)**
Filed 2026-11-05 by TD-156 batch 1. `ItemMeta` renders its value in `text-gray-600`. On a card's `bg-slate-800` that is 1.93:1, against the 4.5:1 AA floor. `ItemMeta`'s own stories sit on a light background, so they never saw it. It shows once a card is opened: `SpellCard` and `DeityCard` use `ItemMeta` in their panels. Their `Expanded` and `Plain` stories carry `a11y: { test: "todo" }` until this is fixed.

**Fix:** a lighter value colour that holds on `slate-800` (as TD-155 did for four other colours), then drop the two `todo` parameters in each story file. Check the page's other `ItemMeta` uses (the cards of other domains) and a light background, so the fix does not trade one failure for another.

**Outcome:** a revert, not a new colour. TD-155 caused this item. Its `gray-400 → gray-600` change answered a measurement taken on a white story canvas, and `ItemMeta` never sits on white. Its only callers are `SpellCard` and `DeityCard`, both `bg-slate-800`. No other domain's card uses it: `MagicItemCard` and the rest only share the `…MetaField` name. Measured with Tailwind v4's own `oklch` values on `slate-800`:

| Value colour    | Contrast |
| --------------- | -------- |
| `text-gray-600` | 1.94:1   |
| `text-gray-500` | 3.03:1   |
| `text-gray-400` | 5.63:1   |
| `text-gray-300` | 9.96:1   |

`text-gray-400` is back. That is the original colour, and the lightest step still dim enough to read as secondary next to the white label. `ItemMeta.stories.tsx` now renders on a dark card decorator, so its axe check judges the surface the app actually shows. The four `todo` parameters in `SpellCard.stories.tsx` and `DeityCard.stories.tsx` are gone, so those stories gate at `"error"` again. The light-background check the fix text asked for does not apply: there is no light-background use to protect. The lesson went into `docs/TESTING.md` §Stories: a story renders a component on the surface it lives on.

**Not done here:** the grey scale elsewhere. `ItemMeta` was the only finding; the ~120 raw colour classes are still Phase 5's design-system question, as TD-112's reverted overrides showed.

### TD-158 ✅ Inline feature lists break heading order in edit forms — **DONE (2026-11-05)**

**(original)**
Filed 2026-11-05 by TD-156 batch 2. Two axe findings, both in the Daggerheart edit forms:

- **`heading-order`.** `EntityForm` titles itself with `PageTitle`, an `h1`. The inline lists under it (`InlineOrderedList`, `DhClassFeatureList`, `DhSubclassFeatureList`) title themselves with an `h3`, skipping `h2`. It shows in the Edit story of `DhAdversaryForm`, `DhClassForm`, `DhEnvironmentForm` and `DhSubclassForm`.
- **`label-content-name-mismatch`.** `DhSubclassFeatureList`'s per-tier add button has the visible text of `dhSubclasses.features.addButton` but an `aria-label` of `addToTier` ("Aggiungi un privilegio: {tier}"), which does not contain it. WCAG 2.5.3 wants the visible text inside the accessible name.

Those four Edit stories, and the stories of `DhSubclassFeatureList`, carry `a11y: { test: "todo" }` until this is fixed.

**Fix:** the list title at the level the page gives it (a prop, or `h2`), and the add button's `aria-label` starting with its visible text. Then drop the `todo` parameters. Check the 5e `LootList`-shaped lists for the same heading skip.

**Outcome:**

- **Heading order.** The inline lists' titles went from `h3` to `h2`: `InlineOrderedList` (adversary experiences and features, environment features), `DhClassFeatureList` and `DhSubclassFeatureList`. Every one of them renders only inside an edit form, directly under `EntityForm`'s `h1`. The subclass list's per-tier headings moved down with them, from `h4` to `h3`. The classes stay the same, so nothing changes visually. `SectionTitle` was not adopted: it is `font-bold`, and switching would have restyled the lists too.
- **Accessible name.** `dhSubclasses.features.addToTier` now starts with the button's visible text: "Aggiungi privilegio: {tier}" / "Add feature: {tier}", where it was "Aggiungi un privilegio: {tier}" / "Add a {tier} feature".
- **The 5e check the fix asked for found the same skip.** `SceneList` titles itself with `SectionTitle` (`h2`), but each scene's title was a styled `span`. So `SceneCreatureList`'s and `LootList`'s `h4` titles followed an `h2`. The scene title is now an inline `h3`, which fills the gap. No campaign story existed yet to catch it (TD-156 batch 3), so `SceneList.test.tsx` pins it.
- **Tests.** The five Daggerheart stories are back on `a11y.test: "error"`, and all ten story files around these lists pass. `DhSubclassFeatureList.test.tsx` now queries the tier headings at level 3. The new `SceneList` test fails without the change.

### TD-160 ✅ `daggerheart-classes.spec.ts` runs past the default 30 s E2E budget — **DONE (2026-11-05)**

**(original)**
Filed 2026-11-05, while PRs #424 and #425 were red on E2E alone. `daggerheart-classes.spec.ts:81` failed in all four red CI runs that day, two of them on `main` pushes (09:38 and 14:50), so it was not caused by the PRs. Every time, all of its assertions had passed. It then ran out of the default 30 s test timeout in the cleanup: `gotoRow`'s `goto` or `networkidle` wait, or `deleteRow`'s wait for the `DELETE`. The flow is two domains, a class with features reordered inline, a subclass, a refused delete and four cleanup deletes. Locally it takes 34.5 s, so it can never fit in 30 s; it only passed on CI when the retries happened to run fast. The other long Daggerheart specs set their own budget (`daggerheart-environments` 120 s, `daggerheart-armor-loot` 90 s), and this one never did.

`daggerheart-communities.spec.ts:45` failed alongside it in three of those runs, as flaky (it passed on retry). Its `deleteRow` clicks the confirm, then gives the row the default 5 s to disappear. It never waits for the `DELETE`, and on a cold dev server the route's first compile can take longer than that.

**Outcome:**

- **Classes spec:** `test.setTimeout(120_000)`, with a comment saying why, as `daggerheart-environments` does.
- **Communities spec:** `deleteRow` waits for the `/api/` `DELETE` response before asserting the row is gone, the same pattern `daggerheart-classes.spec.ts` uses.
- **Local run:** both specs pass, at 34.5 s and 24.2 s.

**Not done:** `accounts.spec.ts` (`Target page, context or browser has been closed`) and `a11y.spec.ts:617` each failed once that day, on a run already slowed by the classes timeout and its retries. Neither recurred. Revisit only if one does.

### TD-159 ✅ The NPC link in a scene's creature row fails `label-content-name-mismatch` — **DONE (2026-11-05)**

**(original)**
Filed 2026-11-05 by TD-156 batch 3. `SceneCreatureList` links a creature to its NPC page with the visible text `sceneCreature.list.npcLink` ("Scheda PNG") but an `aria-label` of `npcLinkLabel` ("Scheda del PNG {name}"), which does not contain it. WCAG 2.5.3 wants the visible text inside the accessible name. English passes by luck ("NPC page" / "NPC page for {name}"); Italian does not. The statistics link beside it is fine ("Statistiche di {name} …" starts with "Statistiche").

Every story of `SceneCreatureList` and `SceneList` that shows a creature row linked to an NPC carries `a11y: { test: "todo" }` until this is fixed.

**Fix:** reword `sceneCreature.list.npcLinkLabel` in `it.json` so it starts with the visible text ("Scheda PNG di {name}"), then drop the `todo` parameters. Search the other `aria-label`s built from a catalogue key for the same mismatch (TD-158 found one in `DhSubclassFeatureList`).

**Outcome:**

- **The Italian label.** `sceneCreature.list.npcLinkLabel` is now "Scheda PNG di {name}". It used to read "Scheda del PNG {name}". The English, "NPC page for {name}", already contained "NPC page".
- **The `todo` markers.** They are gone from `SceneList.stories.tsx` (5) and `SceneCreatureList.stories.tsx` (3), so those stories gate at `"error"` again. With the old label, 8 of their 11 stories fail `label-content-name-mismatch`.
- **The search the fix asked for found one more, in English only.** It paired every catalogue-built `aria-label` with its visible catalogue text, in both locales. `scene.encounter.resetLabel` read "Reset the creature count of "{title}"" next to a visible "Reset the count". It is now "Reset the count of creatures in "{title}"". The Italian pair already matched. The other hits were icon-only buttons the heuristic paired with the next button's text.
- **Why the English one got through.** Stories run in Italian by default, so axe never measured it. Any English-only copy is unchecked until a story is run with the English locale (a `locale` global already exists in `.storybook/preview.tsx`).

### TD-156 ✅ 171 UI components have no story yet — **DONE (2026-11-05)**

**Filed 2026-11-05** with ADR-0021. The first change covered the shared layer: buttons, form inputs, components, typography, the dashboard chrome, the login form and one domain form (`SpellForm`). It also set up the infrastructure and patterns for the rest. The remaining components are listed by domain in `.storybook/pendingStories.ts`. `storyCoverage.test.ts` keeps that list honest: a new component with no story fails `pnpm test`, and so does a pending entry a story now covers.

**(original)** Plan: one PR per batch, each removing its lines from `PENDING_STORIES`:

1. ~~5e domains: spells, magic items, NPC, deities, factions, treasures (cards, forms, libraries).~~ Done 2026-11-05: 26 stories in 18 files, fixtures in `.storybook/fixtures/`.
2. ~~Daggerheart: `daggerheart/` and the eleven `dh*` folders.~~ Done 2026-11-05: 48 components, one story file each, fixtures in `.storybook/fixtures/daggerheart.ts`. Found TD-158.
3. ~~Campaigns and calendar.~~ Done 2026-11-05: 44 components in 44 story files, fixtures in `.storybook/fixtures/campaigns.ts` and `calendar.ts`. Found TD-159.
4. ~~Geography and `app/modules/maps`.~~ Done 2026-11-05: 40 components in 40 story files. The map fixtures (a drawn PNG map, `MapStage`, `mockWorld`) are in `.storybook/fixtures/maps.tsx` and `.storybook/public/api/maps/`. Found TD-161 – TD-167. `MapMain` is vendored and asks OpenStreetMap for tiles; it renders in isolation only because its story answers Leaflet's `getTileUrl`.
5. ~~What is left: accounts, search, rich text, the data shells, `ModalButton`, `ImageInput`, the location assignment components.~~ Done 2026-11-05: 22 components in 22 story files, fixtures in `.storybook/fixtures/zones.ts`. The async data shells mock the readers (`mocked(fetchFilteredSpells)`, `fetchRecordLinkTargets`, `getViewer`); `fetchRecordLinkResolution` is not a stub, since it does not import Prisma.

**Outcome:** five batches, one PR each (#419 infrastructure, #421, #422, #425, #426, #428), and every component has a story or is a context with no UI of its own. `PENDING_STORIES` is deleted. `storyCoverage.test.ts` now requires a story for every component; the exemption list, `NO_UI_OF_THEIR_OWN`, moved to `.storybook/noUiComponents.ts`. The batches found TD-157 – TD-159 (fixed and archived) and TD-161 – TD-167 (open), plus TD-155 and TD-160 beside them.

### TD-168 ✅ A scene's rows overflow a phone-width screen — **DONE (2026-12-15)**

**(original)**
**Filed 2026-12-15** by SPEC-038 T1, whose check of every touched component's stories at 390px found it. In `SceneList` the scene header, and in `SceneCreatureList` and `LootList` each row, keep their action buttons (up, down, "Modifica", "Elimina") on one line that does not wrap, so at 390px the stories are 443px wide on `main` and the buttons run past the card's edge. T1's 14px scene-kind badge widens the scene header by 10px (453px); it did not cause the overflow, and the creature and loot rows, which T1 did not touch, overflow the same way.

**Fix:** let the action group wrap under the title below `sm`, or move the rarely used actions into `RowActionsMenu` as SPEC-037 T4 did for the admin tables. Check with the `SceneList` stories at 390px.

**Outcome:**

- **The rows wrap when they do not fit, not below a breakpoint.** The scene header and each creature and loot row are `flex-wrap`. Their content takes `grow basis-64` (scene) or `grow basis-48` (rows), and the action group drops under it once the content would get narrower than that. A `sm:` breakpoint, as the fix text proposed, would not have been enough: from `md` the creature and loot lists sit in two columns, each as narrow as a phone. Each action group wraps too, as a last resort.
- **The actions stay buttons.** Moving them into `RowActionsMenu` would have hidden the reorder arrows, which are used while building an adventure, behind a click.
- **The regression test is a story.** `SceneList`'s `PhoneWidth` story sets a 390px viewport, which the Vitest addon applies to the browser too, and its play function fails if the page is wider than the screen. Before the fix it measured 437px.
- **Desktop is unchanged.** At 1280px the actions sit on the right of each row as before, checked by screenshot.

### TD-171 ✅ `sortFields` from the URL is trusted: a player sorts by hidden data, bad JSON crashes a list — **DONE (2026-12-22)**

**(original)**
**Filed 2026-12-22** by the whole-repo audit (its findings 2 and 13). Two halves of one untrusted input:

- **Player leak.** `readerQueryInput` (`app/lib/data/visibility/readerQuery.ts:26-44`) strips only the `dmOnly` sort keys, and `getQuery` (`app/lib/data/getQuery.ts:100-105`) copies every key and direction into Prisma's `orderBy`. The rows blank a hidden zone or faction; the order does not. `/dashboard/dnd5e/npc?sortFields={"location":"asc"}` groups the NPCs who share a hidden zone, `{"faction":"asc"}` sorts a hidden faction's "none" apart from a real null, and `{"sceneCreatures":{"_count":"desc"}}` ranks the revealed NPCs by the DM's private encounter rows.
- **Crash.** `validateParams` (`app/lib/data/validateParams.ts:52-56`, and the array branch near `:28`) runs `JSON.parse` in a Zod `.transform` placed after `.catch(null)`. Zod 4 does not catch a throwing transform, so `?sortFields=x` or `?classes=abc` renders the error page, and `/api/export/spells?sortFields=x` returns 500. `readerQuery.ts:55`'s comment ("a malformed value becomes no sort") is false.

**Fix:** for a player, drop `sortFields` entirely in `readerQueryInput` and delete `withoutSortTerms` — players never get a sort control (`SortableHeader` renders only in the DM's admin table). For everyone: `try { return JSON.parse(val) } catch { return null }` at both parse sites, and in `getQuery` keep only entries whose direction is `"asc"` or `"desc"` and whose key passes `isKeyOfItem(field, pageMetaFields)`. Tests: a player's `{"location":"asc","faction":"asc"}` yields no sort (`readerQuery.test.ts`); malformed `sortFields` and an object direction yield the default order (`getQuery.test.ts`). Fix the comment at `readerQuery.ts:55`.

**Outcome:**

- **A player's list query carries no sort.** `readerQueryInput` drops `sortFields` whole for every scope but the DM's, and `withoutSortTerms` is deleted, with the false comment that said a malformed value becomes no sort. A player has no sort control: `SortableHeader` renders only in `EntityListTable`, which only the `admin/` pages use. _Corrected 2026-12-22 (TD-189): only on the npc, deity, magic-item and faction lists, the four `readerQueryInput` callers._ _The catalogue lists (spells, classes, subclasses, domains, domain cards, ancestries, communities, weapons, armor) keep `getQuery`'s checked sort for a player too, which leaks nothing, since a catalogue has no `dmOnly` field._
- **Malformed JSON no longer crashes a list or an export.** Both parse sites in `validateParams` share `parseJson`, which returns null when `JSON.parse` throws. _Corrected 2026-12-22 (TD-189): true of the server only. The client's `parseSerializedArray` still threw on `?classes=abc` during render, so this item's own repro still showed the error page, on `/dashboard/dnd5e/spells` and on `/admin/spells`, until TD-189._
- **`getQuery` keeps only valid sort terms, for everyone.** A term reaches Prisma's `orderBy` only if its direction is `"asc"` or `"desc"` and its key is an own key of `pageMetaFields`. That is `Object.hasOwn`, not `isKeyOfItem` as the fix text said: `isKeyOfItem` is `key in obj`, which lets `constructor` through. `SearchParams.sortFields` is now typed `unknown`, which is what it is until `getQuery` checks it.
- **Tests, all red before the fix:** `readerQuery.test.ts` (a player's `{"location":"asc","faction":"asc"}` yields no sort) and `getQuery.test.ts` (malformed JSON, an object direction, an unknown direction, an undeclared field, `constructor`, a JSON string and a JSON array all fall back to the default order; a valid term survives beside an invalid one; a malformed array filter is dropped).
- **Not done:** a DM can still name another domain's field, since `pageMetaFields` is one flat namespace, and Prisma refuses it. Filed as TD-189.

### TD-172 ✅ A Server Action POST lets a player render any DM-only page — **DONE (2026-12-22)**

**(original)**
**Filed 2026-12-22** by the audit (finding 1). `proxy.ts:172` skips the player rewrite for any request carrying a `next-action` header (`isServerAction`, `:62-67`), so that a player can sign out from the 403 page. But when an action sets a cookie, Next re-renders the POSTed URL into the response, and the DM-only pages read their data unguarded (`campaign/[campaignId]/page.tsx` → `fetchCampaignById`), relying on the rewrite: ADR-0020 and `requireDmPage.ts:13-15` both say a layout guard does not stop page data. `selectCampaign` is callable by any player, sets a cookie, and is in every dashboard page's bundle. A player who POSTs it to `/dashboard/dnd5e/campaign/1` gets campaign 1's notes and ladder, even another table's. The same should hold for `world/`, `treasures/`, `adventure/`, `adversaries/`, `environments/` and `loot/` (not verified one by one). `proxy.test.ts:164` pins the hole.

**Fix:** drop `!isServerAction(req) &&` at `proxy.ts:172` and delete `isServerAction`. The rewritten POST lands on `/[locale]/access-denied`, whose `forbidden.tsx` carries `SignOutButton`, so sign-out keeps working. Change `proxy.test.ts:164` to expect the rewrite on a DM-only path and pass-through on a `PLAYER_PAGES` path, and add an e2e in which a player signs out from a DM-only URL. Fallback if sign-out breaks: `await requireDmPage()` as the first line of each DM-only `page.tsx`.

**Outcome:**

- **The audit's assumption holds for every DM-only section.** Checked against `main` at `b4efd388`: of the 68 pages under `[system]/`, only `admin/accounts`, `account` and `import` call `requireDmPage()` themselves. `admin/`, `campaign/`, `world/`, `treasures/`, `adventure/`, `adversaries/`, `environments/` and `loot/` guard only in their layouts, which do not keep a page's data out (ADR-0020). `selectCampaign` reaches all of them: `CampaignSelector` is in `DashboardHeader`, which the `[system]` layout renders.
- **A Server Action's POST is rewritten like the page itself.** `proxy.ts` drops `!isServerAction(req) &&` and deletes `isServerAction`. A player's action posted to a DM-only URL now runs against `access-denied`, so whatever it re-renders is the 403 page. On a `PLAYER_PAGES` path it goes through as before.
- **Sign-out still works, so the fallback was not needed.** The 403 page's button posts that page's own action, which runs after the rewrite. Checked by running the new E2E locally, against a dev server on :3101 since :3000 was taken. Next resolves the action's redirect on the server, so the login form renders under `/`, not `/login`: the test checks for the form, then that the session is gone.
- **Tests:** `proxy.test.ts`'s pass-through case is now two. A Server Action posted to `campaign/1` is rewritten (red before the fix); one posted to `npc` goes through. `accounts.spec.ts` gains a player who signs out from `campaign`'s 403 page and from the header's menu on `spells`. No E2E covered signing out before. `accounts`, `player-diary`, `player-journey` and `player-records` passed locally. `player-map` failed locally the same way with `main`'s proxy, filed as TD-191.
- **Docs:** ADR-0020 rule 3 carries a dated reversal of its pass-through bullet; `ARCHITECTURE.md` §5 says the POST is rewritten.
- **Not checked:** the leak itself end to end. No request carrying `selectCampaign`'s action id was replayed against a real campaign page, before or after the fix. The unit test pins the proxy's answer, which is where the hole was.

### TD-173 ✅ Place titles become HTML in the map's Leaflet tooltips — **DONE (2026-12-23)**

**(original)**
**Filed 2026-12-22** by the audit (finding 3). `app/modules/maps/hooks/useNavigableChildren.ts` passes the raw `child.title` to `bindTooltip` for areas (permanent tooltip, near `:253`) and pins (near `:300`). Leaflet 1.9 sets string content with `innerHTML`. Titles are only `z.string().min(1)`, from the form and from the SPEC-033 import, and there is no CSP. A title such as `<img src=x onerror=…>` runs in every viewer's browser: players on their read-only map, and the DM with DM rights.

**Fix:** bind an element, one per layer: `const label = document.createElement("span"); label.textContent = child.title;`. Test: a title containing `<b>` reaches the tooltip as text.

**Outcome:**

- **A title reaches Leaflet as an element holding text.** `textLabel` (`app/modules/maps/lib/utils/`) builds a `<span>` with `textContent`, and `useNavigableChildren` passes one to each `bindTooltip`, for areas and pins.
- **Tests:** `useNavigableChildren.test.ts` binds a title holding an `<img onerror>` to an area and a pin and checks that it arrives as text (red before the fix); `textLabel.test.ts` checks the same in a real Leaflet tooltip.
- **No other title reaches Leaflet as a string.** Checked every `bindTooltip`, `bindPopup` and `divIcon` under `app/`: landmarks bind neither, the measure tool's tooltip is a formatted number, and the vendored `useMapMarkers` and `LeafletMarker` get no user text. There is still no CSP.

### TD-174 ✅ The import's zip-bomb caps run after each entry is fully inflated — **DONE (2026-12-23)**

**(original)**
**Filed 2026-12-22** by the audit (finding 5). `app/lib/import/unzipEntries.ts` pushes the whole zip to fflate's `Unzip` in one call (near `:144`), so each entry's whole compressed payload reaches `UnzipInflate.push` at once and is inflated into a growing buffer before `ondata` checks the cap (`:122-135`). `UnzipInflate` has no `terminate`, so `file.terminate()` does nothing, and a data descriptor or a false declared size skips the pre-check. About 1 MB of deflated zeros becomes about 1 GB, enough to get the Node process killed. The existing "bomb" test passes only because its 5 MB fits in memory. SPEC-033 §5 and ADR-0024 promise the opposite.

**Fix:** push in 16 KB slices, stop at the first problem, and replace `terminate()` with a per-file `stopped` flag that `ondata` checks, so later chunks add no duplicate problems. Test: a 300 MB zero entry with a falsified size and a 1 MB cap is refused without being inflated. Lands before TD-175, which raises the reachable archive size.

**Outcome:**

- **The zip is pushed in 16 KB slices, and the first problem stops the reading.** DEFLATE inflates at most about 1032 to 1, so at most some 16 MB are inflated between two checks of the caps, whatever the entry declares.
- **A cut-off entry is no longer inflated.** `UnzipInflate` has no `terminate`, so `StoppableInflate` adds one that drops the rest of the entry's bytes. The fix text's `stopped` flag alone was not enough: an oversized _image_ does not refuse the archive, so 200 MB of zeros under `images/` would still have been inflated, slice by slice, on the server's only thread. The flag is there too, for stored (uncompressed) entries, which have no decoder to stop.
- **One problem per cause.** An oversized entry was named once per chunk, and an unknown compression method twice.
- **Tests:** an entry past its cap, with a falsified size and with none (a data descriptor), is refused, or left out when not fatal, after one slice of about seven reaches the decoder (all four red before the fix). It is 200 KB rather than the 300 MB suggested, since what is measured is the bytes pushed: a first version built 64 MB of zeros and timed out on a CI runner. A 301-entry archive, with and without data descriptors, is read back byte for byte, since headers now fall across slices.

### TD-177 ✅ Deleting a place leaves its child areas' footprints behind — **DONE (2026-12-23)**

**(original)**
**Filed 2026-12-22** by the audit (finding 7). `app/lib/data/maps/deletePlace.ts:69` moves the children to the grandparent with `lat` and `lng` null but keeps `footprint`; `unplacePlace.ts:63` clears all three. The placement checks treat any sibling with a footprint as an area, so the invisible outline refuses valid placements on the grandparent's map, and placing the child again draws its old polygon from the deleted map.

**Fix:** add `footprint: Prisma.JsonNull` to the child-zone `updateMany`, and to `deletePlace.test.ts:88`'s expected data.

**Outcome:**

- **`deletePlace` clears the child areas' `footprint`** with their `lat` and `lng`, as `unplacePlace` does. `deletePlace.test.ts` expects it (red before the fix).
- **Not repaired:** outlines left behind by earlier deletions stay in the database. Placing such an area and then moving it back to the unplaced places clears its outline.

### TD-179 ✅ EntityForm has no pending state and no catch — **DONE (2026-12-23)**

**(original)**
**Filed 2026-12-22** by the audit (finding 8). `app/features/records/forms/EntityForm.tsx` (the shell of about nineteen record forms) awaits the mutation with no saving flag and no `try`. The submit button stays enabled, so a double-click runs two creates and makes two rows. A mutation that throws (`requireDm`'s `UnauthorizedError`, `toDatabaseError`) goes to `[system]/error.tsx`, which unmounts the form and loses the input. `useMutationSubmit` (TD-126) already handles both for the bespoke forms. Related: coerce-integer validators such as `dhClassMeta.ts:19` have no int4 maximum, so 3000000000 passes Zod and overflows Postgres.

**Fix:** use `useMutationSubmit()` in `EntityForm` and pass `isPending={isSaving}` to `FormActions`; give the coerce-integer validators `.max(2_147_483_647)`, as `campaignCalendarMeta.ts:61` does. Test a rejected mutation.

**Outcome:**

- **`EntityForm` saves through `useMutationSubmit`.** The submit button is pending while the mutation runs, and a mutation that throws ends in a toast with the form and its input still there.
- **The form submits with `onSubmit`, not a form action.** React holds back the state an action sets until the action ends, so the pending state would never have been seen.
- **The button stays pending until the list is back.** `useMutationSubmit` clears its flag when the save ends, before the navigation does; `saveFinished` runs in a transition that covers that gap, or a second click there would still have created a second row.
- **Every typed integer is capped to its `int4` column,** in the `z.coerce` validators of the metas and in `nullableAmountValidator`, which the fix text did not name and eleven fields use. Those with no minimum get one too. `integerLimits.test.ts` checks every field whose validator turns text into a number, so a new one cannot miss the cap.
- **Tests:** two clicks make one create and the button is busy; a rejected mutation keeps the text and shows the toast (both red before the fix).

### TD-175 ✅ Setting import is a Server Action, so any archive over 1 MB fails — **DONE (2026-12-23)**

**(original)**
**Filed 2026-12-22** by the audit (finding 4). `previewSettingImport` and `importSetting` are `'use server'` actions that receive the zip as FormData. Next's default Server Action body limit is 1 MB and `next.config.ts` does not raise it, so a setting with one map gets HTTP 413 and the generic "failed" step; the 200 MB `maxArchiveBytes` is unreachable. Raising `bodySizeLimit` alone would not do: the import posts to a dashboard URL, which `proxy.ts` matches and buffers to at most 10 MB. The e2e uploads a few-KB zip, so CI cannot see it. ADR-0017 already gives the 1 MB cap as the reason uploads are route handlers.

**Fix:** one route handler, `POST app/api/import/route.ts` (`?dryRun=1` for the preview), calling `requireApiDm()` before `request.formData()` as `app/api/maps/upload` does, then the existing logic with `'use server'` removed. The duplicated file and size guard (`previewSettingImport.ts:35-51`, `importSetting.ts:72-87`) then exists once. `ImportSettingForm` keeps its props, defaulting to fetch wrappers. Test with an archive over 1 MB. After TD-174.

**Outcome:**

- **The dry run and the import are one route handler,** `POST /api/import` (`?dryRun=1` for the preview). It checks `requireApiDm()` before it reads the body, and the file and size guard exists once. `previewSettingImport` and `importSetting` are plain server functions that take the zip's bytes; `ImportSettingForm` calls the route by default (`postSettingArchive.ts`). A refused archive answers 422 with its problems.
- **`importSetting` no longer calls `revalidateDashboard`.** That call only matters inside a Server Action, whose response carries the re-rendered page (ADR-0014). The form calls `router.refresh()` after an import instead, as `DeleteRecordDialog` does after its `DELETE`.
- **Tests:** the E2E import now sends an 11 MB archive, past both the action's 1 MB and the proxy's 10 MB; `route.test.ts` covers the guard, the dry run, the refusals and the cap.
- **Still true:** the upload is held in memory while it is read, as the two image uploads do. The 200 MB cap is checked once the body has been received, so only the DM can make the server hold more.

### TD-176 ✅ Importing into an empty install can leave the world unreachable — **DONE (2026-12-23)**

**(original)**
**Filed 2026-12-22** by the audit (finding 6). On an empty install, `app/lib/data/import/writeSetting.ts:305-342` writes the archive's parentless places as roots without checking that the result is a world the app can show. `fetchRootPlace` wants a `region` root with a map: a root map listed in `missingImages` or refused by the byte sniff is written with `mapImage` null, a city, plane or dungeon root is not a region, and two parentless places make two roots. The geography page then says "no world yet", and `createRootPlace` answers `worldAlreadyExists`. No UI path is left.

**Fix:** in `checkArchiveRelations`, refuse an archive without exactly one parentless place of kind `region`. Add a `rootMapMissing` problem, raised in both preview and import when the install has no root and the archive root's map is absent or refused, before `storeArchiveImages` runs. Test the empty install with a missing root map.

**Outcome:**

- **An archive's places must have one root, a region.** `checkArchiveRelations` refuses a second parentless place (`severalRoots`) and a root of another kind (`rootNotRegion`), whether or not the install has a world. **Departs from the fix text:** an archive with no places is accepted, because an install with records and no world exports exactly that.
- **On an install with no world, the root's map must be there and be an image.** `checkRootMap` raises `rootMapMissing` in the preview and in the import, before any image is stored. With a world already there, the root becomes a place under it and may arrive without its map, as before.
- **Tests:** each refusal, and that the import stores nothing and opens no transaction after one. Not run against an empty database end to end.
- **Not repaired:** an install already stuck by this bug stays stuck. It needs its root row fixed by hand.

### TD-178 ✅ Dragging a landmark skips the sibling-area placement check — **DONE (2026-12-23)**

**(original)**
**Filed 2026-12-22** by the audit (finding 9). `app/lib/data/maps/updatePoi.ts:42-55` writes `lat` and `lng` with no check, while `createPoi`, `placeLandmark` and `updateZonePosition` all run `checkPointPlacement` (SPEC-009 §7: the server check is the rule). A landmark dragged into an area is accepted, and from then on `checkAreaPlacement`'s `findSwallowedPins` refuses every edit of that area's outline.

**Fix:** when both `lat` and `lng` are given, read the row's `zoneId` and run `checkPointPlacement({ parentId: zoneId, point: [lat, lng] })`, returning its errors; the client already reverts on `!result.ok`. Test in `updatePoi.test.ts`.

**Outcome:**

- **A move is checked like a placement.** `updatePoi` reads the landmark's own `zoneId` and position, and runs `checkPointPlacement` when a coordinate really changes. The client already put the marker back on a refusal, with its "not saved" notice.
- **Coordinates resent unchanged are not checked,** so a landmark that an older version let into an area can still be renamed.
- **Not repaired:** a landmark already inside an area stays there, and still blocks edits of that area's outline until it is dragged out.
- **Tests:** four new cases in `updatePoi.test.ts` fail against the old code, the refusal among them.

### TD-180 ✅ New inline rows take position `length + 1`, which collides after a delete — **DONE (2026-12-23)**

**(original)**
**Filed 2026-12-22** by the audit (finding 14). Scenes, creatures, loot and adventures (`SceneList.tsx:79`, `SceneCreatureList.tsx:82`, `LootList.tsx:67`, `AdventureLadder.tsx:74`) and the five Daggerheart inline lists (`createDhClassFeature.ts:34-42` and its siblings; a subclass feature's tier move uses `tierSize(tier) + 1`) send `items.length + 1` from the client. Deletes leave gaps and the reads order by position alone, so A(1), C(3) plus a new D gives two rows at 3, whose order can flip between loads. `pinRecord.ts:70-75` and `copyAdventure.ts` already compute `_max + 1` on the server.

**Fix:** compute `(_max.position ?? 0) + 1` per parent (and tier) on the server in every inline-collection create and in `updateDhSubclassFeature` on a tier change, drop `position` from the client calls, and add `{ id: "asc" }` as the second `orderBy` key in the reads. Test: delete, create, and the new row is last.

**Outcome:**

- **The server places a new row.** Scenes, creatures, loot and the five Daggerheart lists take one past the highest position of their parent (and tier), through `nextPosition`. `buildOrderedRowCreateSchema` drops `position` from what a client may send. The campaign forms no longer send it on an edit either, so an edit cannot undo a reorder made elsewhere.
- **A subclass feature that changes tier** goes to the end of the new tier, worked out in `updateDhSubclassFeature`.
- **Adventures are different on purpose.** SPEC-013 §5.2 lets the DM type an adventure's position, so the server keeps what was typed. The form now suggests one past the last adventure instead of the count plus one.
- **Reads break ties by `id`,** so rows that already share a position keep one order. They are not renumbered; moving either row up or down does that.
- **Tests:** `rowPositions.test.ts` runs the eight creates against a parent whose highest position is 3.

### TD-181 ✅ A password reset does not end the account's existing sessions — **DONE (2026-12-23)**

**(original)**
**Filed 2026-12-22** by the audit (finding 11). The jwt callback (`app/lib/auth/sessionCallbacks.ts:28-45`) re-reads only `role` and `active`, and `setAccountPassword` and `changeOwnPassword` write only the hash. A session stolen before the reset keeps working, since Auth.js rolls the expiry while the session is used. Only disabling the account ends it, and nothing tells the DM so.

**Fix:** at sign-in, put a short fingerprint of `users.password` in the token (sha256, 16 characters; the token is a JWE); in the refresh, select `password` and return null when the fingerprint differs. Side effect: changing one's own password signs that session out. Test in `sessionCallbacks.test.ts`.

**Outcome:**

- **The token carries `passwordFingerprint`,** 16 hex characters of the stored hash's sha256. The jwt callback and the proxy's `dashboardAccess` both compare it with the row and treat a difference as signed out.
- **Changing your own password signs you out too,** as filed. The account page says so before and after.
- **A token with no fingerprint is refused,** so everyone signs in once more after this ships. Filling it in was rejected: a Server Component cannot write the refreshed cookie back, so an old stolen token would have stayed valid through every later reset.
- **Tests:** unit cases in `sessionCallbacks.test.ts` and `dashboardAccess.test.ts`, and `accounts.spec.ts` now checks that the DM's reset ends the player's open session.

### TD-182 ✅ Login timing reveals which emails have accounts — **DONE (2026-12-23)**

**(original)**
**Filed 2026-12-22** by the audit (finding 12). `app/lib/auth/authorizeCredentials.ts:36-43` returns at once for an unknown email and runs a cost-10 `bcrypt.compare` for a known one, so the response time sorts emails into registered and not. That undoes `requestDmAccount`'s answer-alike design. There is no rate limit yet (SPEC-012 F5).

**Fix:** always compare, against a module-level dummy hash when the user does not exist, then `if (user && passwordsMatch && user.active) return user`. Test that bcrypt runs for an unknown email.

**Outcome:**

- **An unknown email now costs a bcrypt comparison too,** against a fixed hash of discarded random bytes at `hashPassword`'s cost of 10. If that cost ever changes, the fixed hash has to change with it.
- **The refusal is logged for an unknown email as well,** which the early return used to skip.
- **Still open:** there is no rate limit (SPEC-012 F5).
- **Measured** with the real bcrypt here: 61 ms for a known email with a wrong password, 62 ms for an unknown one. **Test:** `authorizeCredentials.test.ts` checks that an unknown email is compared.

### TD-183 ✅ The cross-search total is capped at 30 but shown as the full count — **DONE (2026-12-23)**

**(original)**
**Filed 2026-12-22** by the audit (finding 15). Each searcher is a `fetchFiltered*` call returning at most `DEFAULT_ITEMS_PER_PAGE` (30) rows, and `capGroup` (`app/lib/data/search/searchAllDomains.ts:236-239`) sets `total: items.length`. `SearchResultGroup` shows it as the full count, so 45 matching spells read "(30)" and "see all 30".

**Fix:** when `items.length === DEFAULT_ITEMS_PER_PAGE`, mark the group capped and render "30+", with no count queries; fix `SearchDomainGroup`'s doc comment.

**Outcome:**

- **A full page now reads "30+".** `SearchDomainGroup.hasMore` is set when a list reader returned `DEFAULT_ITEMS_PER_PAGE` rows, with no count query. Exactly 30 matches also read "30+", which is accepted.
- **Places are exempt:** `searchPlacesByTitle` reads every match, so their count is always exact.
- The link reads "See all results in Spells (30+)", since "all 30+ results" reads badly.
- **Tests:** a case in `searchAllDomains.test.ts` and the `MoreThanAPage` story.

### TD-184 ✅ Column sort arrows show filter state, and SortableHeader duplicates useFilterController — **DONE (2026-12-23)**

**(original)**
**Filed 2026-12-22** by the audit (finding 16). `app/features/records/list/SortableHeader.tsx:73` passes the column's filter state (`queryValue !== null`) as `SortButton`'s `isActive`, and the direction comes from the global `sort` param. A sorted column shows no arrow, a filtered one shows a false arrow, and the next sort on another column starts from the leftover direction. Lines 66-82 repeat `useFilterController.ts:21-54`.

**Fix:** derive this column's direction from its own `sortFields` entry, take the filter state from `useFilterController(fieldKey)`, and keep only `onSort` (about 25 lines fewer). Test the icon.

**Outcome:**

- **`useColumnSort` reads the column's own `sortFields` entry,** and `SortableHeader` takes its filter from `useFilterController`. `SortButton` takes one `direction`, null when the list is not sorted by it.
- **The first click on a column now sorts ascending.** It used to turn round whatever the last sort had been, so a first click could give either order.
- **The name column shows its arrow on a list nobody has sorted,** since that list is in name order; its first click is then descending.
- `useFilterController` no longer returns `sortValue`, which nothing else read.
- **Tests:** the arrow cases in `SortableHeader.test.tsx`.

### TD-185 ✅ NPC and deity `assignLocation` are identical 103-line files — **DONE (2026-12-23)**

**(original)**
**Filed 2026-12-22** by the audit (finding 18). `app/lib/data/npc/assignLocation.ts` and `app/lib/data/deities/assignLocation.ts` differ only in their comments, and each says "change both or neither".

**Fix:** one shared function, in its own file, taking what differs (the Prisma delegate and the revalidation target); the two files become thin calls, and their existing tests keep passing.

**Outcome:**

- **`app/lib/data/maps/assignEntityLocation.ts` holds the rules once.** `assignNpcLocation` and `assignDeityLocation` keep their own `requireDm()` and pass their table, page and "not found" message. Both existing suites pass unchanged.

### TD-186 ✅ Dead client-side list helpers in `app/lib/utils` — **DONE (2026-12-23)**

**(original)**
**Filed 2026-12-22** by the audit (finding 17). `sortByField`, `filterByMeta`, `createEmptyArray` (returns `[]` on every branch, with Italian comments), `isObjectArray`, `isNumberArray`, `isStringArray`, `isValidFunction` and the `Indexable` type predate Prisma-side filtering. Only their own tests and each other reference them; knip's `project` covers only `app/components` and `app/features`, so it cannot see them. Dead rather than unwired, and the DM approved deleting them on 2026-12-22.

**Fix:** delete them with their tests (about 338 lines, including `__test__/utils/createEmptyArray.test.ts`) and their rows in `docs/TESTING.md`.

**Outcome:**

- **Deleted with their tests:** `sortByField`, `filterByMeta`, `createEmptyArray`, `isObjectArray`, `isNumberArray`, `isStringArray`, `isValidFunction` and `Indexable`. `docs/TESTING.md` no longer lists them.
- `isValidDataArray`, which `getSearchParam` uses, stays.

### TD-187 ✅ Three dependencies nothing imports — **DONE (2026-12-23)**

**(original)**
**Filed 2026-12-22** by the audit (finding 19). `@radix-ui/react-dialog` (only in `.storybook/main.ts:13`'s optimiser list; `vaul` brings its own copy), `autoprefixer` (Tailwind v4's `@tailwindcss/postcss` prefixes on its own) and `ts-node` (the scripts run through `tsx`). knip's `ignoreDependencies: [".*"]` hides them.

**Fix:** remove the three from `package.json`, and `"@radix-ui/react-dialog"` from `.storybook/main.ts`.

**Outcome:**

- **Removed** `@radix-ui/react-dialog`, `autoprefixer` and `ts-node` from `package.json`, and the first from Storybook's optimiser list. The lockfile only loses entries.
- `vaul` still brings its own `@radix-ui/react-dialog`. knip's `ignoreDependencies: [".*"]` is unchanged, so the next unused dependency will not be reported either.

### TD-188 ✅ Map images are served with no Cache-Control — **DONE (2026-12-23)**

**(original)**
**Filed 2026-12-22** by the audit (finding 20). `app/api/maps/[id]/image/route.ts:31-33` sends only `Content-Type`. Map ids are fresh UUIDs per upload and never rewritten, yet browsers refetch up to 10 MB on every load.

**Fix:** `Cache-Control: private, max-age=31536000, immutable` (private, because the route is access-checked). Check first that nothing writes new bytes under an existing id. Test the header.

**Outcome:**

- **The map route sends `Cache-Control: private, max-age=31536000, immutable`,** as the record-image routes already did. Checked first: `FilesystemImageStore.put` always writes under a new UUID, for an upload and for an import, so no id ever changes its bytes.
- **Accepted:** a player who has already opened a map keeps their browser's copy after the DM hides the place. They cannot find its address in the app any more, and had already seen it.

### TD-190 ✅ A NUL byte in a list's search or string filter likely fails the query — **DONE (2026-12-23)**

**(original)**
**Filed 2026-12-22** by TD-189's fix, and **not reproduced**: that session had no local database. `validateParams` passes any string, so `?query=%00` reaches Prisma's `contains` as a parameter holding `\u0000`, which Postgres refuses in a `text` value (SQLSTATE 22021, "invalid byte sequence"). If so, it is the error page on every list, players' included, and a 500 from `/api/export/*`. The same holds for a `string`-typed field filter.

**Fix:** reproduce it first, with `?query=%00` on a list. Then drop a string param that holds `\u0000` in `validateParams`' string branch and its `query`, as TD-189 dropped out-of-range integers. Test it there.

**Outcome:**

- **Reproduced against a local database:** `?query=%00` returned 500 with SQLSTATE 22021 on `/spells`, on `/npc`, on `/search` and from `/api/export/spells`.
- **`validateParams` drops a `string` filter or `query` holding `\u0000`,** through one `textParam` schema. The list then shows unfiltered, as it does for an out-of-range integer.
- **Cross-entity search needed its own check:** with the term dropped, each domain would have answered with its first page. `searchAllDomains` now returns no results for such a term, as for an empty one.

### TD-191 ✅ `player-map.spec.ts` fails on a local database holding earlier runs' landmarks — **DONE (2026-12-23)**

**(original)**
**Filed 2026-12-22** by TD-172, whose local E2E run found it. Against a local `.env.test` database that holds the `E2E shown` and `E2E hidden` landmarks of three earlier runs (one older than that session), the spec times out in its `finally`: `deleteLandmark` → `openPopover` (`:73` → `:46`). It fails the same way with `main`'s `proxy.ts`, so TD-172 did not cause it. A run that fails there leaves its own two landmarks behind, so the next run starts from more. CI's database is fresh each run, so CI is not affected. Not diagnosed: the likeliest cause is that every run places its landmarks at the same two points (`{ x: 420, y: 260 }` and `{ x: 520, y: 320 }`), so the markers stack.

**Fix:** find the cause first. If it is the stacking, delete leftover `E2E shown` and `E2E hidden` places when the spec starts, or place each run's landmarks where no earlier marker sits.

**Outcome:**

- **Stacking alone is not the cause.** With three interrupted runs' landmarks left at the same two points, the spec passed: landmarks are read by `createdAt`, so the newest marker is on top.
- **A leftover a little further south is.** Leaflet draws southern markers above northern ones. With an old marker moved 8 map pixels south, the spec failed in `openPopover`: the pointer click hit the old marker for ten seconds. That can happen when an earlier run placed its landmark on a slightly different view.
- **`openPopover` now dispatches the click on the marker itself,** so a marker above it no longer matters. The same database then passed `player-map`, `player-journey` and `campaign-preview-parity`, which share the helper. Pointer clicks on markers stay covered by `map-landmark-popover.spec.ts`.
- **Not proven:** the original database is gone, so its exact failure, in `deleteLandmark`, was not reproduced. SPEC-045 T3 had since changed that helper to reload the map before each deletion, which may have helped too.

### TD-161 ✅ The map upload dialog has no accessible name — **DONE (2026-12-24)**

**(original)**
**Filed 2026-11-05** by TD-156 batch 4. `MapUploadControl` opens its dialog with `title=""`, on purpose: the file input already has a label, and a title would duplicate it (the comment in the file says so). But Headless UI names the dialog from its title, so the dialog itself has none: axe `aria-dialog-name`. All three stories of `MapUploadControl` carry `a11y: { test: "todo" }`.

**Fix:** give `Modal` a way to name the dialog without printing a visible title (an `aria-label`), or title it "Carica la mappa". Then drop the `todo`.

**Outcome:**

- **The dialog is titled "Mappa del luogo" / "Place map"** (`geography.mapUpload.title`), for a first map and for a replacement. The title is not the drop zone's label, so the two names stay distinct.
- **It also printed an empty `<h2>`**, a second axe finding (`empty-heading`) gone with it.
- **Tests:** the three stories run axe at `error` again and find the dialog by its name.

### TD-162 ✅ A place's entity list repeats each name as image alt text — **DONE (2026-12-24)**

**(original)**
**Filed 2026-11-05** by TD-156 batch 4. `PlaceEntityList` renders `Thumbnail` (whose `alt` is the record's name) right beside the same name as text: axe `image-redundant-alt`. Only the `Listed` story of `PlaceEntityList` has a portrait, and carries `todo`.

**Fix:** pass an empty `alt` where the name is adjacent (a `Thumbnail` prop), keeping the name as alt where the image stands alone. Check the other lists that put a thumbnail beside its name.

**Outcome:**

- **`Thumbnail` takes `isDecorative`,** which empties the `alt`; `PlaceEntityList` passes it.
- **The other lists were checked and keep their `alt`.** The admin lists and `LibraryRow` name the thumbnail after the record on purpose (SPEC-020 §8) and axe does not flag them; the Daggerheart cards' text is a description ("Illustration of …"), not the bare name.
- **Tests:** `Thumbnail.test.tsx`, `PlaceEntityList.test.tsx` and the `Listed` story; `record-images.spec.ts` finds the portrait by element, since a decorative image has no `img` role.

### TD-163 ✅ The destructive removal choice fails contrast when selected — **DONE (2026-12-24)**

**(original)**
**Filed 2026-11-05** by TD-156 batch 4. In `RemovalOutcomeChoices` the "Elimina definitivamente" label is `text-red-600`, and a selected row is `bg-indigo-50`: under 4.5:1 (`color-contrast`). It shows in the `DestructiveChosen` story, which carries `todo`.

**Fix:** `text-red-700` for the destructive label, as TD-155 did elsewhere. Then drop the `todo`.

**Outcome:**

- **Already fixed by the palette tokens:** the label is `text-danger` on `bg-surface-alt`, and the story passed axe as soon as its `todo` went. Only the `todo` was left to remove.

### TD-164 ✅ The map error screen's "Riprova" button fails contrast — **DONE (2026-12-24)**

**(original)**
**Filed 2026-11-05** by TD-156 batch 4. `MapErrorBoundary`'s "Riprova" is white on `bg-blue-500`, 3.76:1 against 4.5:1. It is live code, `GeographyExplorer` wraps the map in it. The `Failed` story carries `todo`.

**Fix:** `bg-blue-600` (check its hover), then drop the `todo`.

**Outcome:**

- **Already fixed by the palette tokens:** the button is `text-on-accent` on `bg-accent`, and the story passed axe as soon as its `todo` went. Only the `todo` was left to remove.

### TD-165 ✅ The vendored map starter components fail four axe rules — **DONE (2026-12-24)**

**(original)**
**Filed 2026-11-05** by TD-156 batch 4. All in the vendored, unwired `app/modules/maps/components/map/`, which is not to be edited without asking (CLAUDE.md, "unused is not dead"), so this item exists to decide, not to fix blindly:

- `MapTileSwitcher`: the main button's `aria-label` ("Tile layer options") does not contain its visible text (`label-content-name-mismatch`).
- `MapDetailsPanel`: the "Directions" label is white 10px text on teal, 3.66:1 (`color-contrast`).
- `MapSearchBar`: the results `listbox` holds buttons, not `option`s (`aria-required-children`).
- `MapMain` mounts `MapTileSwitcher`, so its one story inherits the first.

Those stories carry `todo`. **Decide** whether each is fixed, or the component is deleted if the DM confirms it will never be wired. `MapMain` also asks OpenStreetMap for tiles; its story answers them with Leaflet's `getTileUrl`, since a story may not reach the network.

**Outcome:**

- **Decided: fixed, not deleted.** The DM asked for the remaining items to be done (2026-12-24), and the vendored components stay as inventory (CLAUDE.md, "unused is not dead").
- `MapTileSwitcher`'s button is named after the layer it shows ("Basic: tile layer options"), which also clears `MapMain`.
- `MapSearchBar`'s `listbox` now wraps only the options; the loading and empty messages and "Locate Me" sit beside it, and the field's `aria-controls` is set only while the list exists.
- `MapDetailsPanel`'s contrast was already fixed by the palette tokens.

### TD-166 ✅ The map's context menu is a `menu` of buttons, with a faint heading — **DONE (2026-12-24)**

**(original)**
**Filed 2026-11-05** by TD-156 batch 4. `MapContextMenu` is `role="menu"`, but its entries are plain `<button>`s and a search input: `aria-required-children`. The picker's group headings ("Su questa mappa") are `text-gray-400` on white, 2.6:1. Every open story of the file carries `todo`.

**Fix:** either `role="menuitem"` on the entries (and arrow-key handling that already exists) or drop `role="menu"` for a labelled group of buttons; `text-gray-600` on the headings.

**Outcome:**

- **The panel is a labelled `group`, not a `menu`.** "Posiziona luogo" opens a filter field, which a `menu` may not own, so `menuitem` roles would have left the finding in place. Arrow keys, Home, End and Escape work as before.
- The picker's headings were already fixed by the palette tokens.
- **Tests:** every story of `MapContextMenu` and `WorldMapContextMenu` runs axe at `error`.

### TD-167 ✅ The landmark panel has unnamed selects and a faint empty state — **DONE (2026-12-24)**

**(original)**
**Filed 2026-11-05** by TD-156 batch 4. In `MapPOIPanel`'s form the kind and category `<select>`s sit under a `<label>` with no `htmlFor` (`select-name`), and the empty state's subtitle is `text-gray-400`, 2.6:1. The `Add`, `Edit` and `Empty` stories carry `todo`.

**Fix:** associate the labels (`htmlFor`/`id`), `text-gray-600` on the subtitle.

**Outcome:**

- **The kind and category selects are associated with their labels,** and so is the title field, which was named only by its placeholder.
- The empty state's subtitle was already fixed by the palette tokens.
- **Tests:** the `Add`, `Edit` and `Empty` stories run axe at `error`.

### TD-169 ✅ Two filter and attach selects are still the browser's — **DONE (2026-12-24)**

**(original)**
**Filed 2026-12-16** by SPEC-038 T2, which moved the calendar's selects onto the styled `Select` and checked the rest of the app's native ones. Two were left native with no design reason to stay, only scope: `LocationFilterControl` (the zone and place filters of the list toolbars) and `AttachEntityButton` (the map popover's "Collega" pair). Neither sits on a calendar, history, world-creation or map-upload page, which is where SPEC-038 §8 checks; both show the browser's arrow. The header's switchers and `SelectButtonery`'s long-group select stay native on purpose, with the reason written beside them.

**Fix:** move both onto `Select` (with `keepOrder` where the order is meaningful), and give their unit tests, stories and the e2e specs that call `selectOption` on them (`map-landmark-popover`, `record-images`, `map-move-between-maps`) a click-the-option step, as SPEC-038 T2 did for `campaign-calendar`.

**Outcome:**

- **Both use the kit's `Select`** (`app/components/forms/Select`): the list toolbars' zone and place filters, and the "Collega" pair, which has lived in `EntityPickerDialog` since SPEC-044 and now also uses `Field` for its labels. Options keep the order given.
- **No click-the-option step was needed.** The fix was written for SPEC-038's listbox; since SPEC-044 T12b a single choice in the kit is a native `<select>`, so `selectOption` still works and no e2e spec changed.
- **Tests:** the two stories check the kit's 44px touch target (red before the change). `map-landmark-popover`, `map-move-between-maps` and `npc-list` pass.

### TD-170 ✅ The Lighthouse TTFB budget is Lighthouse's pass line, not the CI baseline — **DONE (2026-12-24)**

**(original)**
**Filed 2026-12-16** by SPEC-034 T5. Simulated LCP turned out blind to server render time (a 2 s delay in a Server Component left it at ~265 ms), so `lighthouserc.js` asserts the document's observed `server-response-time` too. Its budget is 600 ms, Lighthouse's own pass line, because no baseline existed when it was added; the other budgets follow SPEC-034 §9 Q4 (baseline + margin). The job summary's "TTFB ms" column now records the baseline on every run.

**Fix:** after a few green runs on `main`, set `server-response-time` per page to the highest CI median + 20% (with a floor if the medians are a few milliseconds, as TBT has), and record the numbers in SPEC-034 §11.

**Outcome:**

- **The TTFB budget is per page:** 104 ms on the spells list, 100 ms on the new-spell form and on the map, down from 600 ms on every page.
- **Baseline:** 66 green CI runs from 2026-12-17 to 2026-12-24, read from the job summaries' "TTFB ms" column. Medians were 30–86 ms (spells list), 25–58 ms (new-spell form) and 21–48 ms (map). The budget is the highest + 20%, with a 100 ms floor: + 20% alone would give 70 and 58 ms, less than the spread between runs.
- **Not re-tested with a delay:** SPEC-034 T5's throwaway 2 s delay already showed the assertion fails on a slow render; only its number changed.

### TD-189 ✅ A hand-written list URL still crashes a list page or an export, for players too — **DONE (2026-12-22)**

**(original)**
**Filed 2026-12-22** by TD-171's fix, as "A DM's hand-written `sortFields` naming another domain's field fails the query". **Widened the same day**: an adversarial review of #582 confirmed its player leak closed, but found, against `main` at `d29e6d63`, that a crafted list URL still renders the error page (or a 500 from `/api/export/*`) in five more ways, players included. The first fix text was wrong too: `pagesConfig[pageType].fields` lets `revealedTo` through and drops `location`, and `enabledMeta` has no `location`.

1. **The client's parse is unguarded.** `parseSerializedArray.ts:21` calls `JSON.parse` with no `try`, so `?classes=abc` throws during render, through `SpellLibrary` → `SelectButtonery` → `useFilterController` → `getSearchParam` on `/dashboard/dnd5e/spells`, and through `SortableHeader` on `/admin/spells`. TD-171's own repro.
2. **Array filters trust any JSON.** `getQuery.ts:18` validates with `Number(value) >= 0`, so `"3"`, `[5]`, `true`, `""`, `[]` and `[[1]]` pass and build a `hasSome` Prisma rejects.
3. **Sort keys outside the page's columns pass.** `Object.hasOwn(pageMetaFields, field)` checks a registry that is flat across domains: a player crashes `/dashboard/dnd5e/spells?sortFields={"rarity":"asc"}` (the catalogue lists skip `readerQueryInput`), and the DM crashes `/admin/npc?sortFields={"revealedTo":"asc"}`, a relation list that is in `pagesConfig.npc.fields`.
4. **Integers above `int4`.** `zodConfig.integer` and `getQuery`'s `id` accept any number from 0: `?level=3000000000` and `?id=3000000000` are a Postgres P2020, `?id=1e20` a Prisma validation error. `id` works on every list page, a player's too.
5. **A weak test.** `getQuery.test.ts`'s object-direction row named an undeclared key, so the key check rejected it and the direction check had no test.
6. **Docs.** `ARCHITECTURE.md` and TD-171's outcome said a player's list takes no sort, and TD-171's outcome that malformed JSON no longer crashes a list.

**Fix:** guard the client parse; accept only a whole number within `int4` for integer and array filters and for `id`, and cap `parseIdParam`/`positiveIdParam` there; give `getQuery` the page's sortable keys, exactly what `SortableHeader` can send (`name` plus each `listConfig` column not `sortable: false`, `location` included); add the missing test row; correct the docs.

**Outcome:**

- **The client reads malformed JSON as no ids.** `parseSerializedArray` returns `[]` when `JSON.parse` throws. No other client `JSON.parse` reads a URL value. `SortableHeader.test.tsx` renders with `?classes=abc`.
- **`getQuery` sorts only by the page's own columns.** `QueryOptions.sortKeys` is the allow-list, from the new `sortableKeys(pageType)` in `listConfig.ts`, and all 17 list fetchers pass it; the export route reads through them, so it is covered. Absent, the URL sorts nothing. `listConfig.test.ts` pins `location` in and `revealedTo` out.
- **Every integer list param is a whole number within `int4`.** One predicate, `isListInteger` (`app/lib/utils/validators/`), with `MAX_INT4` in `config/constants.ts`, now backs `validateParams`' integers, `getQuery`'s integer and array filters and its `id`. An array filter must be one JSON number. Three more params had the same gap and are capped with it: `page` (`?page=1e20` made a `skip` past 64 bits, which Prisma refuses), and the npc and deity lists' `zoneId` and `poiId` in `buildLocationWhere` (`Number.isInteger(1e20)` is true). `parseIdParam` (every `[id]` route and the export's `id`) now answers above `int4` with a 400, `positiveIdParam` with null. The form validators are untouched: their cap is TD-179.
- **Tests, all red before the fix:** `parseSerializedArray.test.ts`, `validateParams.test.ts`, `parseIdParam.test.ts`, `positiveIdParam.test.ts` and `listConfig.test.ts` (new); new rows in `getQuery.test.ts` (each wrong-shaped array value, out-of-range integers, ids and pages, another domain's field, a relation list, no `sortKeys`) and `buildLocationWhere.test.ts`. The object-direction row with a sortable key passed before the fix, as it should: it pins the direction check, which no row tested alone.
- **Not checked live:** no local database in this session, so no E2E run and no request against a real list; Prisma's own rejections of `skip: 1e20`, `id: 1e20`, `hasSome: ["3"]` and `orderBy: { rarity }` were confirmed with a client that never connects.
- **Found beside it:** a NUL byte in a string param, filed as TD-190.
