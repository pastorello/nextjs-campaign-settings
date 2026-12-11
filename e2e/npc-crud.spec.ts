import { test, expect, type Page } from "@playwright/test";

import messages from "@/messages/it.json";
import { chooseRowAction, ROW_ACTION } from "./helpers/rowActions";

/**
 * The same round trip for NPCs — the domain with the most fields, so it is the
 * one most likely to break when the metadata layer changes (TD-08, TD-19).
 *
 * See spells-crud.spec.ts for why the dialog assertions target elements inside
 * the dialog rather than the dialog itself.
 */
const uniqueName = () => `E2E PNG ${Date.now()}`;

/** See spells-crud.spec.ts: a new record is not on page 1 of a real library. */
const gotoPng = async (page: Page, name: string) => {
  await page.goto(
    `/dashboard/dnd5e/admin/npc?query=${encodeURIComponent(name)}`
  );
  // Row buttons open client-side dialogs; a click that lands before
  // hydration is swallowed (seen on CI, 2026-09-18).
  await page.waitForLoadState("networkidle");
};

const rowFor = (page: Page, name: string) =>
  page.getByRole("row").filter({ hasText: name });

test.describe("NPC CRUD", () => {
  test("an NPC can be created, edited and deleted", async ({ page }) => {
    const name = uniqueName();
    const editedName = `${name} mod`;

    await page.goto("/dashboard/dnd5e/admin/npc");
    await page
      .getByRole("link", { name: messages.npc.page.newItemButton })
      .click();

    await expect(
      page.getByRole("heading", { name: messages.npc.form.createTitle })
    ).toBeVisible();

    await page.getByLabel(messages.common.fields.name.label).fill(name);
    await page
      .getByRole("button", { name: messages.npc.form.createButton })
      .click();

    await page.waitForURL("**/dashboard/dnd5e/admin/npc");

    await gotoPng(page, name);
    await expect(rowFor(page, name)).toBeVisible();

    await rowFor(page, name)
      .getByRole("button", { name: messages.common.table.edit })
      .click();

    const editDialog = page.getByRole("dialog");

    // See spells-crud.spec.ts: the dialog title is rendered twice, so a heading
    // query here is a strict-mode violation.
    await expect(
      editDialog.getByLabel(messages.common.fields.name.label)
    ).toBeVisible();

    await editDialog
      .getByLabel(messages.common.fields.name.label)
      .fill(editedName);
    await editDialog
      .getByRole("button", { name: messages.npc.form.editButton })
      .click();

    await expect(editDialog).toHaveCount(0);

    await gotoPng(page, editedName);
    await expect(rowFor(page, editedName)).toBeVisible();

    await chooseRowAction(page, rowFor(page, editedName), ROW_ACTION.delete);
    await page
      .getByRole("dialog")
      .getByRole("button", { name: messages.common.form.delete })
      .click();

    await expect(rowFor(page, editedName)).toHaveCount(0);
  });
});
