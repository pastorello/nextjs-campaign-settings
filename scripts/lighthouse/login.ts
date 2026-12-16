/**
 * SPEC-034 / ADR-0023: signs in to a running production build through the
 * real login form, with Playwright's library API (not the test runner, whose
 * `webServer` would start `pnpm dev`), and writes the `Cookie` header that
 * `lighthouserc.js` hands Lighthouse through `extraHeaders`.
 *
 *   tsx scripts/lighthouse/login.ts
 *
 * LIGHTHOUSE_BASE_URL             the running app (default http://localhost:3000)
 * PLAYWRIGHT_CHROMIUM_EXECUTABLE  a Chromium to use instead of Playwright's
 *                                 own download (cloud sessions, cloud-setup.sh)
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

import { chromium } from "@playwright/test";

import messages from "@/messages/it.json";
import { TEST_USER } from "@/e2e/fixtures/testUser";

import { cookieHeader } from "./cookieHeader";
import { COOKIE_HEADER_FILE, lighthouseBaseUrl } from "./paths";

const step = (name: string) => console.log(`login: ${name}`);

async function main(): Promise<void> {
  const baseUrl = lighthouseBaseUrl();
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
  const browser = await chromium.launch(
    executablePath ? { executablePath } : {}
  );
  try {
    const page = await browser.newPage();

    step(`open ${baseUrl}/login`);
    await page.goto(`${baseUrl}/login`);

    step("fill in the form as the seeded user");
    await page.getByLabel(messages.common.auth.email).fill(TEST_USER.email);
    await page
      .getByLabel(messages.common.auth.password)
      .fill(TEST_USER.password);
    await page
      .getByRole("button", { name: messages.common.auth.submit })
      .click();

    step("wait for the dashboard");
    await page.waitForURL("**/dashboard/dnd5e", { timeout: 30_000 });

    const header = cookieHeader(await page.context().storageState());
    mkdirSync(dirname(COOKIE_HEADER_FILE), { recursive: true });
    writeFileSync(COOKIE_HEADER_FILE, header, { mode: 0o600 });
    step(`session cookie written to ${COOKIE_HEADER_FILE}`);
  } finally {
    await browser.close();
  }
}

main().catch((error: unknown) => {
  console.error("login: failed —", error);
  process.exitCode = 1;
});
