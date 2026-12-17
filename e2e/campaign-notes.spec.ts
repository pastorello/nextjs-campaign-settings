import { test, expect } from "@playwright/test";

import messages from "@/messages/it.json";

import { ensureCampaignPath } from "./helpers/ensureCampaign";

const t = messages.campaign;

/**
 * SPEC-039 T2: the campaign's own notes, on the page's "Note" tab — read-only
 * with "Modifica", edited in place with Salva/Annulla, kept across a reload,
 * and cleared back to the empty state. The campaign may be shared with other
 * specs, so this one leaves its notes empty, as it expects to find them
 * either way.
 */
test("the DM writes the campaign's notes on the Note tab and clears them", async ({
  page,
}) => {
  const text = `Fili aperti ${Date.now()}`;
  const campaign = await ensureCampaignPath(page);

  await page.goto(campaign);
  await page.getByRole("link", { name: t.tabs.notes }).click();
  await expect(page).toHaveURL(/\?tab=notes/);
  // The edit swaps in a client-side editor; a click before hydration is lost.
  await page.waitForLoadState("networkidle");

  const editor = page.getByRole("textbox", {
    name: t.fields.notes.label,
    exact: true,
  });
  // The header has its own "Modifica": take the notes' (the card's, or the
  // empty state's when the shared campaign has none). The session diary
  // below (T3) has an empty state of its own, so scope to the notes.
  const section = page.getByTestId("campaign-notes-section");
  const notes = section.getByTestId("campaign-notes");
  const edit = (scope: typeof notes) =>
    scope.getByRole("button", { name: messages.common.table.edit }).click();
  await edit(notes.or(section.getByTestId("empty-state")));
  await editor.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type(text);
  await page.getByRole("button", { name: messages.common.form.save }).click();

  await expect(notes).toContainText(text);
  await expect(editor).toHaveCount(0);
  await page.reload();
  await expect(notes).toContainText(text);

  // Annulla keeps what was saved.
  await page.waitForLoadState("networkidle");
  await edit(notes);
  await editor.click();
  await page.keyboard.type(" scartato");
  await page.getByRole("button", { name: messages.common.form.cancel }).click();
  await expect(notes).toContainText(text);
  await expect(notes).not.toContainText("scartato");

  // An emptied editor clears the notes: back to the empty state.
  await edit(notes);
  await editor.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Delete");
  await page.getByRole("button", { name: messages.common.form.save }).click();
  await expect(page.getByText(t.notes.emptyTitle)).toBeVisible();
  await expect(notes).toHaveCount(0);
});
