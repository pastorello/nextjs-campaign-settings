import { expect, type Page } from "@playwright/test";

import messages from "@/messages/it.json";

import { chooseRowAction, ROW_ACTION } from "./rowActions";

/** Creates a spell with only a name, from the admin form. */
export async function createSpell(page: Page, name: string) {
  await page.goto("/dashboard/dnd5e/admin/spells/new");
  await page
    .getByLabel(messages.common.fields.name.label, { exact: true })
    .fill(name);
  await page
    .getByRole("button", { name: messages.spells.form.createButton })
    .click();
  await page.waitForURL("**/dashboard/dnd5e/admin/spells");
}

/** Deletes the spell named `name` from the admin list, if it is there. */
export async function deleteSpell(page: Page, name: string) {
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

/** The spell list filtered to `query`, hydrated. */
export async function gotoSpellList(page: Page, query: string) {
  await page.goto(`/dashboard/dnd5e/spells?query=${encodeURIComponent(query)}`);
  // A click before hydration is swallowed (seen on CI, 2026-09-18).
  await page.waitForLoadState("networkidle");
}
