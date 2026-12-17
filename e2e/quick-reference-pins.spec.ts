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

/** The search page for a term, its spell result hydrated. */
async function searchFor(page: Page, name: string) {
  await page.goto(`/dashboard/dnd5e/search?query=${encodeURIComponent(name)}`);
  await expect(page.getByRole("link", { name, exact: true })).toBeVisible();
}

/** A spell result's pin toggle on the search page. */
const searchToggleOf = (page: Page) =>
  page.getByTestId("search-group-spells").getByTestId("pin-toggle");

test("a DM pins a spell from the search results, and its list shows it pinned (SPEC-040 T5)", async ({
  page,
}) => {
  const name = `E2E Cercato ${Date.now()}`;
  await createSpell(page, name);

  try {
    await searchFor(page, name);
    const toggle = searchToggleOf(page);
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await page.waitForLoadState("networkidle");

    // The pin is the same one the list page reads.
    await gotoSpell(page, name);
    await expect(toggleOf(page, name)).toHaveAttribute("aria-pressed", "true");

    // And unpinning from search is kept too.
    await searchFor(page, name);
    await searchToggleOf(page).click();
    await expect(searchToggleOf(page)).toHaveAttribute("aria-pressed", "false");
    await page.waitForLoadState("networkidle");
    await searchFor(page, name);
    await expect(searchToggleOf(page)).toHaveAttribute("aria-pressed", "false");
  } finally {
    await deleteSpell(page, name);
  }
});
