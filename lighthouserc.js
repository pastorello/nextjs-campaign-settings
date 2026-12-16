// SPEC-034 / ADR-0023: Lighthouse CI against a running production build.
//
// `pnpm lighthouse` runs: scripts/lighthouse/login.ts (writes the session
// Cookie header) → `lhci collect` (this file) → scripts/lighthouse/
// checkFinalUrls.ts (fails any audit that landed elsewhere, above all on
// /login) → `lhci assert`.
//
// Locally, against the E2E database (TD-65):
//   pnpm build && AUTH_TRUST_HOST=true pnpm start   (with .env.test's DATABASE_URL)
//   pnpm lighthouse
// AUTH_TRUST_HOST: Auth.js refuses `next start` on localhost without it
// (UntrustedHost), and the login then never reaches the dashboard.
//
// Every assertion is `warn` until SPEC-034 T5 sets budgets from the first CI
// baseline (the ratchet rule). Accessibility is reported, never asserted:
// e2e/a11y.spec.ts is the gate (SPEC-034 §9 Q5).
const { readFileSync } = require("node:fs");

const BASE_URL = (
  process.env.LIGHTHOUSE_BASE_URL ?? "http://localhost:3000"
).replace(/\/+$/, "");

// Same path as scripts/lighthouse/paths.ts's COOKIE_HEADER_FILE.
const COOKIE_HEADER_FILE = ".lighthouse-auth/cookie-header.txt";

function readCookieHeader() {
  try {
    return readFileSync(COOKIE_HEADER_FILE, "utf8").trim();
  } catch {
    // lhci also loads this file for `assert`, which needs no cookie.
    return "";
  }
}

// Playwright's pinned Chromium, so the browser moves with the lockfile; a
// cloud session without that download points at its own (cloud-setup.sh).
function chromePath() {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE) {
    return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
  }
  return require("@playwright/test").chromium.executablePath();
}

const PAGES = [
  "/dashboard/dnd5e/spells",
  "/dashboard/dnd5e/admin/spells/new",
  "/dashboard/dnd5e/geography",
];

module.exports = {
  ci: {
    collect: {
      url: PAGES.map((path) => `${BASE_URL}${path}`),
      numberOfRuns: 3,
      chromePath: chromePath(),
      settings: {
        preset: "desktop",
        // `--no-sandbox`: CI runners and cloud containers run as root.
        chromeFlags: "--headless=new --no-sandbox",
        extraHeaders: JSON.stringify({ Cookie: readCookieHeader() }),
        onlyCategories: ["performance", "accessibility", "best-practices"],
      },
    },
    assert: {
      // Median of the three runs per URL.
      aggregationMethod: "median-run",
      assertions: {
        "categories:performance": ["warn", { minScore: 0.9 }],
        "categories:best-practices": ["warn", { minScore: 0.9 }],
        "largest-contentful-paint": ["warn", { maxNumericValue: 2500 }],
        "cumulative-layout-shift": ["warn", { maxNumericValue: 0.1 }],
        "total-blocking-time": ["warn", { maxNumericValue: 200 }],
      },
    },
    // No `upload`: reports stay in .lighthouseci/ and, in CI, the
    // lighthouse-report artifact — never temporary-public-storage (ADR-0023).
  },
};
