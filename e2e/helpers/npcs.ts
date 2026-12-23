import { expect, type Locator, type Page } from "@playwright/test";

import messages from "@/messages/it.json";

import { chooseRowAction, ROW_ACTION } from "./rowActions";

const revealedTo = messages.common.fields.revealedTo.label;

/**
 * Creates an NPC from the admin form, revealed to `campaign` or to none.
 * `fillMore` fills any other field before the form is sent.
 */
export async function createNpc(
  page: Page,
  name: string,
  campaign: string | null,
  fillMore?: () => Promise<void>
) {
  await page.goto("/dashboard/dnd5e/admin/npc/new");
  await page.getByLabel(messages.common.fields.name.label).fill(name);
  if (campaign !== null) {
    await page.getByRole("button", { name: revealedTo }).click();
    await page.getByRole("option", { name: campaign }).click();
    await page.keyboard.press("Escape");
  }
  await fillMore?.();
  await page
    .getByRole("button", { name: messages.npc.form.createButton })
    .click();
  await page.waitForURL("**/dashboard/dnd5e/admin/npc");
}

export async function deleteNpcIfPresent(page: Page, name: string) {
  await page.goto(
    `/dashboard/dnd5e/admin/npc?query=${encodeURIComponent(name)}`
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

/**
 * Attaches an NPC to the landmark whose popover is open: the type, the NPC,
 * then the location dialog, pre-filled with this landmark.
 */
export async function attachNpc(page: Page, popover: Locator, name: string) {
  await popover
    .getByRole("button", { name: messages.geography.popover.attach })
    .click();
  const selects = page
    .getByRole("dialog", { name: messages.geography.attachEntity.trigger })
    .locator("select");
  await selects.first().selectOption("npc");
  await expect(selects.nth(1).locator("option", { hasText: name })).toHaveCount(
    1
  );
  await selects.nth(1).selectOption({ label: name });
  await page
    .getByRole("dialog")
    .getByRole("button", { name: messages.common.form.save })
    .click();
  await expect(
    popover.getByRole("listitem").filter({ hasText: name })
  ).toBeVisible();
}
