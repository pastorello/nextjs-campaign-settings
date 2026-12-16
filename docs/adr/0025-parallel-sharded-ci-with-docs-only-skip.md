# ADR-0025: A parallel, sharded CI pipeline that skips documentation-only pull requests

- **Status:** Accepted
- **Date:** 2026-12-16
- **Deciders:** Maintainer (DM), who asked for CI that does not slow down short pull requests
- **Related:** `.github/workflows/ci.yml`, `playwright.config.ts`, `vitest.config.ts`, [ADR-0023](./0023-lighthouse-ci-with-lhci.md), TD-32

## Context

The project works in short pull requests, and every one of them ran the whole pipeline as a chain. Measured on the last four green PR runs before this change (2026-12-16):

| Job                      | Duration                     | Waited for             |
| ------------------------ | ---------------------------- | ---------------------- |
| Lint & typecheck         | 86–112 s                     | —                      |
| Unit & integration tests | 244–370 s (the run: 316 s)   | —                      |
| Story tests              | 100–133 s                    | —                      |
| Build                    | 50–63 s                      | Lint & typecheck       |
| Lighthouse               | 135–165 s                    | Build                  |
| E2E tests                | 931–1144 s (the run: 1000 s) | Lint & typecheck, Unit |

The critical path was `test` → `e2e`: roughly **21–25 minutes** of wall clock for any change, including a one-line edit to `docs/`. Inside `e2e`, the run step was 1000 s of the job's 1061 s. The suite is 163 tests in 59 files on one worker against `pnpm dev`, and the dev server compiles each route on its first request (`docs/TESTING.md` records a cold first compile of 158 s in a cloud container). That compile is paid on every CI run, because the runner starts cold.

The forces:

- **The four required checks are names in the `main` ruleset** — "Lint & typecheck", "Unit & integration tests", "E2E tests", "Build". Changing the ruleset is a manual setting; the pipeline should keep those names working.
- **E2E specs share one database and run serially by design** (`playwright.config.ts` note 1). More workers on one database would make the CRUD specs depend on each other.
- **The coverage thresholds are a ratchet** (`vitest.config.ts`); whatever splits the unit suite must still enforce them on the whole suite.
- **A skipped required check counts as passed** on GitHub. That is what makes skipping safe — and what makes a wrongly skipped job dangerous.

## Decision

1. **No job waits for another to pass.** `e2e`, `build` and `lighthouse` start with everything else. A failing lint no longer saves E2E minutes, but runner minutes are free on this public repository and the concurrency group already cancels superseded runs.
2. **E2E is split into four shards** (`playwright test --shard=i/4`), a matrix where each shard has its own Postgres service, migrations and seed. Playwright shards by file (the config is not `fullyParallel`) and runs the `setup` and `world-setup` dependency projects on every shard, so each shard is the old serial suite over a quarter of the files.
3. **E2E runs against a production build** in CI: each shard runs `pnpm build`, and `E2E_WEB_SERVER=start` makes `playwright.config.ts` start `pnpm start` instead of `pnpm dev`. One build replaces a cold compile per route. Locally nothing changes.
4. **The unit suite is split into three shards** with Vitest's `--shard` and blob reporter. Each shard collects coverage with thresholds off; a merge job (`vitest --merge-reports --coverage`) enforces the real thresholds on the merged total.
5. **Gate jobs keep the required names.** "Unit & integration tests" is the merge job; "E2E tests" is a job that passes only if every shard passed. Both fail if change detection failed, so a broken classifier cannot turn into a silent pass.
6. **Documentation-only pull requests run only `static`.** A `changes` job diffs the PR's merge commit against its first parent. If every file is Markdown (except `NOTICE.md`, which the credits page renders and a unit test reads), under `docs/`, or `LICENSE`, the test, story, build, Lighthouse and E2E jobs are skipped and the gates pass. Pushes to `main` always run everything.

## Alternatives considered

### Selecting tests from the changed files

Running only the Vitest tests related to the diff (`vitest --changed`) and only the E2E specs that "cover" the touched files would be the fastest for code PRs. Not chosen: the metadata layer is string-keyed and drives every page (CLAUDE.md), so a change in `app/lib/config/` can break any spec, and a file-to-spec map would be a hand-kept list that drifts. Coverage on a partial run cannot be compared with the threshold either. Sharding makes the full suite fast instead of making it partial.

### More Playwright workers on one runner

Cheaper in runners, but the specs share one database and the CRUD specs assert on row counts. Parallel workers would need per-worker databases or per-test isolation — a rewrite of the suite, not a CI change.

### Reusing the `build` job's `.next` in E2E and Lighthouse through an artifact

Saves about a minute of build per job, but puts every consumer back behind `build` and moves a multi-hundred-megabyte artifact per run. The point of this change is that nothing waits.

### A path filter on the workflow trigger (`paths-ignore`)

Not triggering CI at all for docs would leave the required checks pending forever, and the PR could not merge. Skipping jobs inside a run keeps the checks reporting.

## Consequences

**Positive**

- A code PR's wall clock becomes its slowest shard plus setup, instead of `test` + `e2e` in series.
- A documentation PR finishes in the time of `static`, about two minutes.
- E2E tests what ships: a production build, with `AUTH_TRUST_HOST` as in Lighthouse.

**Negative**

- More runners per run (13 jobs on a code PR instead of 6), and each E2E shard repeats install, seed and build. Free here; it would cost money on a private repository.
- A spec that silently depended on state left by a spec in another file can now fail, because that file may run in another shard with a fresh database. That is a real hidden coupling, and the fix belongs in the spec (an idempotent fixture, as `a11y.spec.ts` and `world.setup.ts` do), not in the sharding.
- `next dev`-only behaviour is no longer exercised by E2E in CI. Locally `pnpm test:e2e` still runs against the dev server.
- Shards are balanced by test count per file, and `a11y.spec.ts` alone holds 64 of 163 tests, so shard 1 is the heaviest. Change the shard count in the matrix, not the spec, if it becomes the bottleneck.
- The Playwright HTML report is one artifact per shard (`playwright-report-1` … `-4`).
- The docs-only classifier is a regular expression in `ci.yml`. A new kind of file the app reads at runtime (as it reads `NOTICE.md`) must be excluded from it, or a PR touching only that file would skip the tests.
