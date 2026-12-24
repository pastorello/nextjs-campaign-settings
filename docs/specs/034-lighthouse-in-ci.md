# SPEC-034: Lighthouse (Core Web Vitals) checks in CI

- **Status:** Shipped 2026-12-16 — agreed 2026-10-15 (every §9 recommendation taken, the page set cut from five to three); T1–T5 landed 2026-12-16 as PRs #478, #481, #483, #485 and T5's. §11 has the baseline, the budgets and the deviations.
- **Date:** 2026-10-15
- **Phase:** 5
- **Related:** `.github/workflows/ci.yml` (the `build` and `e2e` jobs this one borrows from) · `e2e/a11y.spec.ts` (TD-15/TD-24, the accessibility gate this does not replace) · `e2e/auth.setup.ts` and `e2e/fixtures/testUser.ts` (the seeded account and the login flow) · [ADR-0020](../adr/0020-roles-in-the-session-and-four-guards.md) (what a valid session carries) · `docs/AGENT_WORKFLOW.md` _Ratchet, do not flip_ · [ADR-0023](../adr/0023-lighthouse-ci-with-lhci.md) (the runner choice; this spec called it ADR-0021 until 2026-12-16, but that number went to Storybook first)

---

## 1. Problem

**Nothing tells the maintainer when a change makes the app slower.** CI proves the code types, lints, passes ~74% coverage, builds for production and has zero axe violations — but no job loads a page and measures it. A heavier bundle, a layout that shifts while the list loads, or a Server Component that now blocks the first paint all merge green and are found, if ever, by the DM noticing the app feels slow.

The only "core-web-vitals" in the repo today is `eslint-config-next/core-web-vitals` in `eslint.config.mjs`: a lint preset that flags known anti-patterns (`<img>` instead of `next/image`, sync scripts). It measures nothing.

## 2. Goal

Every pull request into `main` runs Lighthouse against a production build of the app on a few representative pages, and fails when performance, best practices or the lab Core Web Vitals fall below the level `main` holds today.

## 3. Non-goals

- **Field data.** No `web-vitals` reporting from real browsers, no RUM endpoint, no dashboard. This is lab data on a CI runner.
- **INP.** Interaction to Next Paint needs a real interaction; Lighthouse's navigation audit cannot produce it. Total Blocking Time is its lab proxy and is what is asserted. Anything that describes this check (README, a CV) says "LCP, CLS and TBT", not "all three Core Web Vitals".
- **Replacing the accessibility gate.** `e2e/a11y.spec.ts` asserts zero axe violations on ~30 pages and stays the gate. Lighthouse's accessibility category runs a subset of the same axe rules on three pages; it is recorded, not asserted (§9 Q5).
- **SEO and PWA categories.** Every audited page sits behind auth, so SEO scores mean nothing here; Lighthouse 12 removed the PWA category.
- **A Lighthouse CI server** (`lhci server`), historical charts, or uploading reports to `temporary-public-storage` — that target publishes every report to a public Google bucket. Reports stay a CI artifact.
- **Performance work.** This spec measures. If the baseline shows a slow page, that is a debt item of its own, not part of this spec.
- **Dev-server numbers.** Turbopack's dev server compiles on request and ships unminified code; auditing it would measure the compiler.

## 4. User stories

- As the maintainer, I want a PR that regresses a page's performance to fail CI, so that I find out before merging rather than from the DM.
- As the maintainer, I want the full Lighthouse report of every run kept as an artifact, so that a failure shows which metric moved and why, without re-running anything locally.
- As the maintainer, I want to run the same audit locally with one command, so that I can check a fix before pushing.

## 5. Behaviour

**Main flow (CI)**

1. A new `lighthouse` job in `ci.yml` starts after `build` succeeds, with the same Postgres service, `prisma migrate deploy` and `pnpm db:seed` as the `e2e` job. The seeded data is the workload: every page is measured against the same rows.
2. It builds the app (`pnpm build`) and starts it with `pnpm start` on `:3000`.
3. A login script (`scripts/lighthouse/login.ts`) drives the real login form with Playwright's library API — not the test runner, whose `webServer` would start `pnpm dev` — as the seeded `TEST_USER`, and writes the session cookie to a file outside the repo's tracked paths.
4. `lhci collect` audits each page three times with the **desktop** preset (§9 Q1), sending that cookie through Lighthouse's `extraHeaders`, using Playwright's pinned Chromium (`chromePath`) so the browser version moves with the lockfile, not with the runner image.
5. A guard (`scripts/lighthouse/checkFinalUrls.ts`) reads every report and fails the job if any audit ended anywhere but the URL it asked for — above all on `/login`. Without it, an expired or rejected cookie makes Lighthouse audit the login page in place of every page and pass.
6. `lhci assert` checks the median run of each page against the budgets in `lighthouserc.cjs` (§9 Q4).
7. `.lighthouseci/` is uploaded as the `lighthouse-report` artifact, kept 7 days like `playwright-report`, whether the job passed or not.

**Pages audited** (§9 Q2)

Three, chosen because each exercises a different heavy part of the app; all three render inside the dashboard layout and its navigation (a sidebar when this was written, the two-row top header since SPEC-037), so those are measured on every one. `/login` and `/dashboard/dnd5e` were in the first draft and were cut by the maintainer on cost (roughly a minute of CI per page): the login page is a small public form, and the dashboard home adds nothing the layout does not already bring to the other three.

| Page                                | Why this one                                                                     |
| ----------------------------------- | -------------------------------------------------------------------------------- |
| `/dashboard/dnd5e/spells`           | The largest seeded list: cards, filters, pagination — the metadata layer at work |
| `/dashboard/dnd5e/admin/spells/new` | The heaviest form: two Tiptap rich-text editors (SPEC-019)                       |
| `/dashboard/dnd5e/geography`        | The Leaflet map, the largest client-side module                                  |

**Locally**

`pnpm lighthouse` runs steps 3–6 against an app already running with `pnpm build && pnpm start`, pointed at `.env.test`'s database for the same reason the E2E suite is (TD-65). It does not build or start the app itself: a production build is slow and the person running it decides when it is current. Numbers from a laptop are not comparable with CI's and are not used to set budgets.

**Edge cases**

| Situation                                                   | Expected behaviour                                                                                                                               |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| The cookie is rejected or expires mid-run                   | The final-URL guard fails the job and names the page that redirected                                                                             |
| The login script cannot sign in (form copy or flow changed) | The script fails before any audit runs, with the step that failed                                                                                |
| The seed changes                                            | The numbers may move with it. A PR that changes the seed and moves a budget re-baselines in the same PR and says so                              |
| One run of three is an outlier                              | The median absorbs it; that is why there are three                                                                                               |
| A budget flakes on `main` with no code change               | Widen that one budget through a named debt item that records the observed spread — never by deleting the assertion or turning the job off        |
| The map page has no uploaded map image in CI                | Accepted: the upload dir is empty in CI, so the map measures its own code and tiles, not an image. Stated in the ADR so nobody reads it as a bug |
| A deliberate change makes a page heavier                    | The PR raises that page's budget in `lighthouserc.cjs` and says why in its description; the diff is the record                                   |

## 6. Data model changes

None.

## 7. Metadata changes

None.

## 8. Acceptance criteria

- [x] A PR into `main` runs a `lighthouse` job against a production build; a PR that breaks a budget fails it
- [x] Each page in §5 is audited three times and asserted on its median run
- [x] Assertions cover the performance and best-practices category scores, LCP, CLS and TBT; accessibility is reported, not asserted
- [x] The job fails if any audit's final URL differs from the one requested (`checkFinalUrls` has a unit test that fails without it, on a report fixture redirected to `/login`)
- [x] The cookie-header builder has a unit test (storage state in, `Cookie` header out; no session cookie → throws)
- [x] The `lighthouse-report` artifact is uploaded on success and on failure
- [x] No report is uploaded anywhere outside GitHub Actions artifacts
- [x] Budgets start at the level `main` passes (the ratchet rule), measured from CI runs, not from a laptop
- [x] `pnpm lighthouse` works locally against a running production build, documented in `docs/TESTING.md`
- [x] Coverage has not dropped

## 9. Implementation plan

**Files touched, in order**

| #   | File                                        | Change                                                                                                      |
| --- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| 1   | `docs/adr/0023-lighthouse-ci-with-lhci.md`  | The runner choice and the rejected alternatives (below)                                                     |
| 2   | `package.json`                              | `@lhci/cli` as a dev dependency; `lighthouse` script                                                        |
| 3   | `scripts/lighthouse/login.ts`               | Sign in with Playwright's library API, write storage state                                                  |
| 4   | `scripts/lighthouse/cookieHeader.ts`        | Pure: storage state → `Cookie` header; throws without the Auth.js session cookie                            |
| 5   | `scripts/lighthouse/checkFinalUrls.ts`      | Pure core + thin CLI: fail on any report whose final URL differs from the requested one                     |
| 6   | `lighthouserc.cjs`                          | URLs, `numberOfRuns: 3`, desktop preset, `chromePath`, `extraHeaders`, assertions                           |
| 7   | `.github/workflows/ci.yml`                  | The `lighthouse` job                                                                                        |
| 8   | `.gitignore`                                | `.lighthouseci/` and the cookie file                                                                        |
| 9   | `docs/TESTING.md`, `CLAUDE.md`, `README.md` | How to run it; the command in the commands table; one line in the engineering highlights, worded as §3 says |

**The runner, and what was weighed** (for ADR-0023)

- **Chosen: `@lhci/cli`** in its own job. It already does what would otherwise be written by hand: several runs per URL, the median, declarative assertions with `error`/`warn` levels, and a report directory to upload.
- **Rejected: Lighthouse driven from a Playwright test.** It would reuse `auth.setup.ts` as-is, but the median, the assertions and the report would all be hand-written, and the E2E config's `webServer` starts `pnpm dev` — the one server this must not audit.
- **Rejected: `lhci`'s `puppeteerScript` for the login.** It needs `puppeteer` and a second browser download, for a login Playwright already knows how to do.
- **Rejected: minting the session JWT directly with `@auth/core/jwt`.** Fastest, and no browser — but it hand-builds what ADR-0020's `jwt` callback puts in the token, so it silently drifts the day that callback changes. Driving the real form tests the real thing.
- **Rejected: logging in over HTTP.** There is no `/api/auth/*` route: login is the `authenticate` Server Action, and calling a Server Action from a script means forging its action id.

**Risks**

- **Noise.** Shared runners vary in CPU. Lighthouse's default simulated throttling (Lantern) models the network and CPU from the trace rather than slowing the browser, which keeps the spread smaller than DevTools throttling would; three runs and a median do the rest. If a metric still flaps, the margin widens through a debt item (§5).
- **Job time.** A second production build plus 3 pages × 3 runs. Estimated at 4–6 minutes, running in parallel with `e2e`, which is longer, so the PR's wall-clock time should not grow. Reusing the `build` job's `.next` through an artifact is a later optimisation, not part of this spec.
- **A false green.** An audit of the wrong page passes everything. The final-URL guard exists for exactly this, and its test is the one that must fail first.

**Answered (the maintainer, 2026-10-15)** — every recommendation was taken; Q2 was narrowed.

1. **Desktop or mobile preset?** **Desktop.** The app is where the DM builds the setting, not where sessions are run (CLAUDE.md, 2026-09-22), and that happens at a desk. The mobile preset's 4× CPU slowdown would set budgets for a device this app is not used on. Mobile can be added later as a second, `warn`-only collection.
2. **Which pages?** **Three, not the first draft's five:** the spells list, the new-spell form and the map (§5). At roughly a minute of CI per page, `/login` and the dashboard home did not earn theirs.
3. **Required from day one, or after a burn-in?** **Budgets from the first CI baseline (the ratchet rule); the job becomes a required status check only after ~10 green runs on `main` with no flake.** That is a branch-protection setting the maintainer changes by hand.
4. **Margins.** **Category scores at the baseline median − 0.05; LCP and TBT at the baseline median + 20%; CLS at the baseline + 0.02, and never looser than 0.1** (Google's "good" line). Tightened later through debt items, never loosened silently.
5. **Assert Lighthouse's accessibility score too?** **No — report it.** The axe suite is stricter (zero violations, ~30 pages); a second, weaker gate on the same rules adds a failure that can never be the first one to fire.

## 10. Task breakdown

- [x] **T1** — ADR-0023 _(shipped 2026-12-16; numbered 0023, not the 0021 first planned)_: Lighthouse CI with `@lhci/cli`, the login through Playwright's library, reports as an artifact only; the rejected alternatives above. _(test: none — a document)_
- [x] **T2** _(shipped 2026-12-16)_ — `cookieHeader.ts` and `checkFinalUrls.ts`, test first. _(test: unit — a storage state without the session cookie throws; a report fixture whose final URL is `/login` fails the check)_
- [x] **T3** _(shipped 2026-12-16; config is `lighthouserc.js`, see §11)_ — `login.ts`, `lighthouserc.cjs` with every assertion at `warn`, `pnpm lighthouse`; run locally against `pnpm build && pnpm start` on `.env.test`'s database. _(test: the local run produces three reports, none on `/login`)_
- [x] **T4** _(shipped 2026-12-16; baseline in §11)_ — The `lighthouse` job in `ci.yml`, still `warn`-only, with the artifact upload. Record the first CI runs' medians per page in §11 as the baseline. _(test: the job is green on the PR and the artifact holds 9 reports)_
- [x] **T5** _(shipped 2026-12-16)_ — Assertions to `error` at the baseline with the margins of Q4; `docs/TESTING.md`, `CLAUDE.md` commands, `README.md` highlight; ROADMAP entry ✅. _(test: a throwaway commit that adds a 2 s artificial delay to `/dashboard/dnd5e/spells` fails the job; reverted before merge)_

## 11. Outcome

- Shipped: 2026-12-16
- Baseline (CI median, per page): first CI run, PR #485, 2026-12-16 (ubuntu-latest, desktop preset, Lantern throttling; the job took 2 min 30 s, under the 4–6 min estimate). The artifact held 19 files: 9 reports as JSON and HTML, plus `assertion-results.json`.

  | Page                                | Perf | Best practices | A11y (reported) | LCP ms | CLS   | TBT ms |
  | ----------------------------------- | ---- | -------------- | --------------- | ------ | ----- | ------ |
  | `/dashboard/dnd5e/spells`           | 1    | 1              | 0.98            | 268    | 0.000 | 0      |
  | `/dashboard/dnd5e/admin/spells/new` | 1    | 1              | 0.98            | 227    | 0.000 | 0      |
  | `/dashboard/dnd5e/geography`        | 1    | 1              | 0.98            | 226    | 0.000 | 0      |

  The second run (PR #485's next push) gave LCP 264 / 231 / 256 ms in the same order, spells' accessibility 0.97, everything else equal.

- Budgets (T5, `lighthouserc.js`, all `error`): the baseline is the highest median of six CI runs (two on PR #485, four on PR #489, the delay runs' other pages included), so the gate does not start on a lucky run. Performance and best practices ≥ 0.95 (1 − 0.05); CLS ≤ 0.02 (0 + 0.02); LCP ≤ 337 ms on the spells list, 332 ms on the new-spell form, 307 ms on the map (+ 20%); TBT ≤ 50 ms on every page (see deviations); the document's server response time (TTFB) ≤ 600 ms on every page (see deviations, TD-170).

- Deviations from spec and why:
  - **`lighthouserc.js`, not `lighthouserc.cjs`** (T3). `eslint-config-next`'s file glob leaves `.cjs` out, so its `react-hooks` rule crashed `pnpm lint` on the file; `package.json` has no `"type": "module"`, so `.js` is CommonJS already. `eslint.config.mjs` turns `no-require-imports` off for that one file.
  - **`next start` needs `AUTH_TRUST_HOST=true`** (T3). Auth.js rejects a production server on `localhost` as an untrusted host, and the login never reaches the dashboard. Found on the first local run; the login script failed at its "wait for the dashboard" step, as §5 says it should.
  - **`scripts/lighthouse/paths.ts`** holds the cookie file's path and the base URL (`LIGHTHOUSE_BASE_URL`, default `http://localhost:3000`) for `login.ts`; `lighthouserc.js` repeats the literal path because it is CommonJS and cannot import TypeScript.
  - **`scripts/lighthouse/summary.ts`** (T4) prints each page's per-metric medians to the job log and the job summary: a cloud session cannot download the artifact (the egress proxy refuses it), so without it the baseline could not be read.
  - **Chromium:** `PLAYWRIGHT_CHROMIUM_EXECUTABLE` overrides Playwright's own `executablePath()` in both `login.ts` and `chromePath`, the variable `scripts/cloud-setup.sh` already writes when the Playwright download is blocked.
  - **TBT has a 50 ms floor, not baseline + 20%** (T5). The baseline TBT is 0 ms on all three pages, and 20% of 0 is 0: any main-thread task over 50 ms would fail the job, which is noise rather than a regression. 50 ms is still a third of Lighthouse's desktop "good" line (150 ms); local runs saw up to 70 ms on slower hardware.
  - **A TTFB budget (`server-response-time` ≤ 600 ms), which §8 did not list** (T5). T5's own test showed it is needed: the throwaway 2 s delay in the spells page's Server Component left the job green. Lighthouse's simulated throttling (Lantern) computed LCP at ~265 ms while the observed TTFB and LCP were both ~2 s, so the lab metrics §8 names are blind to server render time — the very regression §1 opens with ("a Server Component that now blocks the first paint"). `server-response-time` is observed, not simulated, and catches it. 600 ms is Lighthouse's own pass line, not a baseline + margin, because the baseline was not measured yet; [TD-170](../TECH_DEBT.md) ratchets it to the CI baseline.
  - **T5's test, run twice on PR #489.** With only §8's budgets, the throwaway 2 s delay passed (spells LCP 265 ms). With the TTFB budget it failed: `server-response-time` found 2021 ms against ≤ 600 ms on the spells list only, while the other two pages read 31 and 22 ms. The failed run still uploaded `lighthouse-report` (19 files), which is §8's "on failure" criterion. The delay was reverted before merge.
  - **LCP budgets re-baselined from six runs, not two** (T5). The first budgets used the higher of PR #485's two runs. PR #489's fourth run, after merging `main`, failed on the new-spell form at 277.4 ms against 277: within the spread, not a regression. LCP medians across the six runs were 264–281 ms (spells list), 223–277 ms (new-spell form) and 222–256 ms (map), so two runs had under-sampled a ±25 ms spread. The budgets are now the highest of the six + 20%. If one still flakes on `main`, §5's rule applies: widen it through a named debt item.
  - **Per-page LCP budgets through `assertMatrix`** (T5). LCP differs per page, so one `assertions` block cannot hold the three budgets; `lhci` then wants `aggregationMethod: "median-run"` on every matrix entry, since it allows no top-level option beside the matrix.
- **TTFB re-baselined, 2026-12-24 ([TD-170](../TECH_DEBT_ARCHIVE.md)).** The 600 ms budget became one per page: the highest median of 66 green CI runs (2026-12-17 to 2026-12-24) + 20%, with a 100 ms floor, because + 20% of the two lighter pages is less than the spread between runs.

  | Page                                | Medians, ms | Highest + 20% | Budget |
  | ----------------------------------- | ----------- | ------------- | ------ |
  | `/dashboard/dnd5e/spells`           | 30–86       | 104           | 104 ms |
  | `/dashboard/dnd5e/admin/spells/new` | 25–58       | 70            | 100 ms |
  | `/dashboard/dnd5e/geography`        | 21–48       | 58            | 100 ms |

- Follow-up debt created: [TD-170](../TECH_DEBT_ARCHIVE.md) (closed 2026-12-24), ratchet the TTFB budget from Lighthouse's 600 ms pass line to the CI baseline. Two more follow-ups are already written into the spec: making the job a required status check after ~10 green runs on `main` (a branch-protection setting the maintainer changes by hand, §9 Q3), and reusing the `build` job's `.next` instead of building twice (§9 Risks).
