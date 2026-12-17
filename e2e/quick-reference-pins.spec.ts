import { test, expect, type Page } from "@playwright/test";

import { createSpell, deleteSpell, gotoSpellList } from "./helpers/spells";

/**
 * SPEC-040 T3: a DM pins a record from its list page, and the pin is kept
 * on the server — it survives a reload — until the DM unpins it.
 *
 * The spell is created here rather than borrowed from the seed, so the test
 * never changes a pin another run or a person relies on, and removed at the
 * end, unpinned first.
 */

/** The spell's pin toggle, found through its row. */
const toggleOf = (page: Page, name: string) =>
  page
    .getByTestId("library-row")
    .filter({ has: page.getByRole("heading", { name, exact: true }) })
    .getByTestId("pin-toggle");

/** The spell list filtered to one spell, hydrated. */
async function gotoSpell(page: Page, name: string) {
  await gotoSpellList(page, name);
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
}

test("a DM pins a spell from its list, and it is still pinned after a reload", async ({
  page,
}) => {
  const name = `E2E Fissato ${Date.now()}`;
  await createSpell(page, name);

  try {
    await gotoSpell(page, name);
    const toggle = toggleOf(page, name);
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    // The icon changes at once; wait for the server's answer before reading
    // the page again.
    await page.waitForLoadState("networkidle");

    await gotoSpell(page, name);
    await expect(toggleOf(page, name)).toHaveAttribute("aria-pressed", "true");

    // Pressing again unpins, and that is kept too.
    await toggleOf(page, name).click();
    await expect(toggleOf(page, name)).toHaveAttribute("aria-pressed", "false");
    await page.waitForLoadState("networkidle");

    await gotoSpell(page, name);
    await expect(toggleOf(page, name)).toHaveAttribute("aria-pressed", "false");
  } finally {
    await deleteSpell(page, name);
  }
});
