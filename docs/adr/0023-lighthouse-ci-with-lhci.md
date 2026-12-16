# ADR-0023: Lighthouse in CI with `@lhci/cli`, signed in through Playwright, reports kept as an artifact

- **Status:** Accepted
- **Date:** 2026-12-16
- **Deciders:** Maintainer (DM) — the choices below are the ones SPEC-034 §9 put to the maintainer and that were answered on 2026-10-15
- **Related:** [SPEC-034](../specs/034-lighthouse-in-ci.md), [ADR-0020](./0020-roles-in-the-session-and-four-guards.md), [ADR-0002](./0002-testing-stack.md), `.github/workflows/ci.yml`, `e2e/auth.setup.ts`, TD-65

> SPEC-034 planned this as ADR-0021. That number went to Storybook ([ADR-0021](./0021-storybook-for-ui-components.md)) before this was written, so it is 0023; the spec was corrected in the same change.

## Context

CI proves that the code types, lints, passes its tests and builds, and `e2e/a11y.spec.ts` asserts zero axe violations. No job loads a page and measures how fast it is, so a heavier bundle or a layout shift merges green (SPEC-034 §1).

The forces that shape how to measure it:

- **Every page worth measuring sits behind auth.** Login is the `authenticate` Server Action (`app/lib/actions/authenticate.ts`). There is no `/api/auth/*` route to call over HTTP, and a valid session is the JWT that ADR-0020's `jwt` callback builds.
- **The E2E config cannot be reused as-is.** `playwright.config.ts`'s `webServer` starts `pnpm dev`, and the dev server compiles on request and ships unminified code. Auditing it would measure Turbopack, not the app.
- **Playwright is already installed and pinned** (`@playwright/test`), and CI already downloads its Chromium. Its library API can drive a browser without the test runner.
- **Lab numbers on shared runners are noisy.** A useful gate needs several runs per page, a median, and budgets with margins.
- **The project ratchets new checks** (AGENT_WORKFLOW, _Ratchet, do not flip_): a check ships at the level `main` passes today.
- **One maintainer.** Whatever is chosen has to be cheap to understand months later, and should not add a second browser or a server to keep alive.

## Decision

We will run Lighthouse in its own `lighthouse` CI job with **`@lhci/cli`** (`lhci collect` + `lhci assert`) against a **production build** (`pnpm build && pnpm start`) seeded like the E2E job. A small script will **sign in through the real login form with Playwright's library API** and turn the resulting storage state into a `Cookie` header that Lighthouse sends with `extraHeaders`. Chromium will be **Playwright's pinned build**, passed as `chromePath`. A **final-URL guard** will fail the job if any audit did not end on the URL it requested. **Reports stay a GitHub Actions artifact** (`lighthouse-report`, 7 days) and are uploaded nowhere else.

The details that follow from it, fixed by SPEC-034 §9: the desktop preset, three pages (the spells list, the new-spell form, the map), three runs per page with the median asserted, and budgets taken from the first CI baseline with the margins of Q4. Accessibility is reported, not asserted.

## Alternatives considered

### Lighthouse driven from a Playwright test

A spec in `e2e/` that calls Lighthouse (for example through `playwright-lighthouse`) would reuse `auth.setup.ts` unchanged and live beside the other browser tests. We did not choose it because everything `lhci` gives for free would be hand-written: several runs, the median, declarative `error`/`warn` assertions, a report directory to upload. And the E2E config's `webServer` starts `pnpm dev`, the one server this must not audit, so it would need a second Playwright config anyway.

### `lhci`'s `puppeteerScript` for the login

`lhci collect` can run a Puppeteer script before each audit, which is the documented way to audit pages behind a login. We did not choose it because it needs `puppeteer` as a dependency and a second browser download, only to fill in a form Playwright already fills in `auth.setup.ts`.

### Minting the session JWT directly with `@auth/core/jwt`

Encoding a token with `AUTH_SECRET` in a script is the fastest option and needs no browser. We did not choose it because it rebuilds by hand what ADR-0020's `jwt` callback puts in the token (role, `active`, id). The day that callback changes, the minted token drifts silently and the audit runs as a session the app would never issue. Driving the real form tests the real thing.

### Logging in over HTTP

Posting credentials to an auth endpoint would avoid the browser too. There is no such endpoint: login is a Server Action, and calling one from a script means forging its action id, which changes on every build.

### `lhci server`, or `temporary-public-storage` as the upload target

A Lighthouse CI server gives history and charts. It is a service to host and keep alive for one maintainer, which is out of scope (SPEC-034 §3). `temporary-public-storage` publishes every report to a public Google bucket, and these reports show authenticated pages. Neither is used.

## Consequences

**Positive**

- A performance or best-practices regression on the three pages fails the PR, with the full report one click away in the artifact.
- The login exercises the real form and the real `jwt` callback, so an auth change cannot leave the audit on a stale session without the final-URL guard noticing.
- The browser version moves with the lockfile (Playwright's Chromium), not with the runner image.
- The same steps run locally as `pnpm lighthouse` against a running production build.

**Negative**

- One more dev dependency (`@lhci/cli`, which brings Lighthouse 13 with it; 0.17.0 as of 2026-12-16) and one more CI job: a second production build and nine audits, estimated at 4–6 minutes, in parallel with `e2e`.
- Lab numbers on shared runners stay noisy. Three runs and a median absorb most of it; a budget that still flaps is widened through a named debt item, never by removing the assertion (SPEC-034 §5).
- The map page is measured without an uploaded map image: the upload directory is empty in CI. It measures the map's own code and tiles. This is intended, not a bug.
- INP is not measured: a navigation audit cannot produce it. TBT is its lab proxy, so anything describing this check says "LCP, CLS and TBT".

**Neutral / follow-up work**

- The job becomes a required status check only after about ten green runs on `main` without flake. That is a branch-protection setting the maintainer changes by hand.
- Reusing the `build` job's `.next` through an artifact, instead of building twice, is a later optimisation.
- A `warn`-only mobile collection can be added later without changing this decision.

## Revisit when

- Auth.js or ADR-0020 gains a supported way to issue a test session that cannot drift from the `jwt` callback. Then minting the token beats driving a browser.
- `@lhci/cli` stops being maintained or falls behind the Lighthouse major that Chromium needs.
- The maintainer wants history across runs. Then `lhci server` (self-hosted, never the public bucket) becomes worth its upkeep.
- The app gains public pages that matter (SPEC-012). Then SEO and an unauthenticated collection come back into scope.
