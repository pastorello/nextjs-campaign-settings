import { test as setup, expect } from "@playwright/test";

import messages from "@/messages/it.json";

import { STORAGE_STATE, TEST_USER } from "./fixtures/testUser";

/**
 * Signs in once and writes the session to disk. Every spec except auth.spec.ts
 * starts from that state, so the login form is driven exactly once per run
 * rather than once per test.
 */
setup("authenticate", async ({ page }) => {
  await page.goto("/login");

  await page.getByLabel(messages.common.auth.email).fill(TEST_USER.email);
  await page.getByLabel(messages.common.auth.password).fill(TEST_USER.password);
  await page.getByRole("button", { name: messages.common.auth.submit }).click();

  await page.waitForURL("**/dashboard/dnd5e");

  // Proves the session is real rather than just a redirect: the dashboard
  // header only renders for an authenticated user.
  await expect(
    page
      .getByRole("navigation", { name: messages.common.nav.mainLabel })
      .getByRole("link", { name: messages.common.nav.sections.compendium })
  ).toBeVisible();

  await page.context().storageState({ path: STORAGE_STATE });
});
