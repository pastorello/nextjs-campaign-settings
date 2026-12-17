import { test, expect, type Page } from "@playwright/test";

import messages from "@/messages/it.json";

import { chooseRowAction, ROW_ACTION } from "./helpers/rowActions";

/**
 * SPEC-040 T3: a DM pins a record from its list page, and the pin is kept
 * on the server — it survives a reload — until the DM unpins it.
 *
 * The spell is created here rather than borrowed from the seed, so the test
 * never changes a pin another run or a person relies on, and removed at the
 * end, unpinned first.
 */
const { pin: pinLabel, unpin: unpinLabel } = messages.quickReference.toggle;
const label = (template: string, name: string) =>
  template.replace("{name}", name);

async function createSpell(page: Page, name: string) {
  await page.goto("/dashboard/dnd5e/admin/spells/new");
  await page
    .getByLabel(messages.common.fields.name.label, { exact: true })
    .fill(name);
  await page
    .getByRole("button", { name: messages.spells.form.createButton })
    .click();
  await page.waitForURL("**/dashboard/dnd5e/admin/spells");
}

async function deleteSpell(page: Page, name: string) {
  await page.goto(
    `/dashboard/dnd5e/admin/spells?query=${encodeURIComponent(name)}`
  );
  await page.waitForLoadState("networkidle");
  const row = page.getByRole("row").filter({ hasText: name });
  if (!(await row.count())) return;
  await chooseRowAction(page, row, ROW_ACTION.delete);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: messages.common.form.delete })
    .click();
  await expect(row).toHaveCount(0);
}

/** The spell list filtered to one spell, hydrated. */
async function gotoSpellList(page: Page, name: string) {
  await page.goto(`/dashboard/dnd5e/spells?query=${encodeURIComponent(name)}`);
  // A click before hydration is swallowed (seen on CI, 2026-09-18).
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
}

test("a DM pins a spell from its list, and it is still pinned after a reload", async ({
  page,
}) => {
  const name = `E2E Fissato ${Date.now()}`;
  await createSpell(page, name);

  try {
    await gotoSpellList(page, name);
    const pinButton = page.getByRole("button", {
      name: label(pinLabel, name),
    });
    await expect(pinButton).toHaveAttribute("aria-pressed", "false");
    await pinButton.click();

    const unpinButton = page.getByRole("button", {
      name: label(unpinLabel, name),
    });
    await expect(unpinButton).toHaveAttribute("aria-pressed", "true");
    // The icon changes at once; wait for the server's answer before reading
    // the page again.
    await page.waitForLoadState("networkidle");

    await gotoSpellList(page, name);
    await expect(
      page.getByRole("button", { name: label(unpinLabel, name) })
    ).toHaveAttribute("aria-pressed", "true");

    // Pressing again unpins, and that is kept too.
    await page.getByRole("button", { name: label(unpinLabel, name) }).click();
    await expect(
      page.getByRole("button", { name: label(pinLabel, name) })
    ).toHaveAttribute("aria-pressed", "false");
    await page.waitForLoadState("networkidle");

    await gotoSpellList(page, name);
    await expect(
      page.getByRole("button", { name: label(pinLabel, name) })
    ).toHaveAttribute("aria-pressed", "false");
  } finally {
    await deleteSpell(page, name);
  }
});
