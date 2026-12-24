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
// Budgets are `error` since SPEC-034 T5 (see `assert` below). Accessibility
// is reported, never asserted: e2e/a11y.spec.ts is the gate (SPEC-034 §9 Q5).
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
      // Budgets from SPEC-034 §11's CI baseline (the highest median of six
      // CI runs, PRs #485 and #489) with §9 Q4's margins: category scores at the
      // baseline − 0.05, LCP at the baseline + 20%, CLS at the baseline + 0.02.
      // TBT's baseline is 0 ms, where + 20% is still 0, so it has a 50 ms
      // floor instead (§11). Simulated LCP is blind to the server: a 2 s delay
      // in a Server Component left it at ~265 ms while the document's TTFB was
      // 2 s. The observed TTFB (`server-response-time`) is what catches a slow
      // server render: the highest median of 66 CI runs + 20%, with a 100 ms
      // floor (TD-170). Tighten through a debt item; loosen only in the
      // PR that makes a page heavier, saying why.
      assertMatrix: [
        {
          matchingUrlPattern: ".*",
          // Median of the three runs per URL. lhci takes no top-level option
          // beside assertMatrix, so each entry names it.
          aggregationMethod: "median-run",
          assertions: {
            "categories:performance": ["error", { minScore: 0.95 }],
            "categories:best-practices": ["error", { minScore: 0.95 }],
            "cumulative-layout-shift": ["error", { maxNumericValue: 0.02 }],
            "total-blocking-time": ["error", { maxNumericValue: 50 }],
          },
        },
        {
          matchingUrlPattern: "/dashboard/dnd5e/spells$",
          aggregationMethod: "median-run",
          assertions: {
            "largest-contentful-paint": ["error", { maxNumericValue: 337 }],
            "server-response-time": ["error", { maxNumericValue: 104 }],
          },
        },
        {
          matchingUrlPattern: "/dashboard/dnd5e/admin/spells/new$",
          aggregationMethod: "median-run",
          assertions: {
            "largest-contentful-paint": ["error", { maxNumericValue: 332 }],
            "server-response-time": ["error", { maxNumericValue: 100 }],
          },
        },
        {
          matchingUrlPattern: "/dashboard/dnd5e/geography$",
          aggregationMethod: "median-run",
          assertions: {
            "largest-contentful-paint": ["error", { maxNumericValue: 307 }],
            "server-response-time": ["error", { maxNumericValue: 100 }],
          },
        },
      ],
    },
    // No `upload`: reports stay in .lighthouseci/ and, in CI, the
    // lighthouse-report artifact — never temporary-public-storage (ADR-0023).
  },
};
