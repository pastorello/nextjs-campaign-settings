import { test, expect } from "@playwright/test";

import messages from "@/messages/it.json";

import { ensureCampaignPath } from "./helpers/ensureCampaign";

const t = messages.sessionNote;

/**
 * SPEC-039 T3: the campaign's session diary, under the campaign's notes on
 * the "Note" tab — a new entry with its defaults, kept across a reload,
 * marked when hidden from the players, read in full, edited and deleted
 * after a confirmation. The campaign may be shared with other specs, so
 * this one finds its entry by a unique title and deletes it at the end.
 */
test("the DM keeps a session diary on the Note tab", async ({ page }) => {
  const title = `Il patto al molo ${Date.now()}`;
  const campaign = await ensureCampaignPath(page);

  await page.goto(`${campaign}?tab=notes`);
  // The form is client-side; a click before hydration is lost.
  await page.waitForLoadState("networkidle");

  const diary = page.getByTestId("session-notes");
  await diary.getByRole("button", { name: t.list.addButton }).click();

  const form = diary.getByTestId("session-note-form");
  // A new entry opens as the next "Sessione N", shared with the players.
  await expect(
    form.getByRole("textbox", { name: t.fields.title.label })
  ).toHaveValue(/^Sessione \d+$/);
  const visible = form.getByRole("checkbox", {
    name: t.fields.visibleToPlayers.label,
  });
  await expect(visible).toBeChecked();

  await form.getByLabel(t.fields.playedOn.label).fill("2026-12-12");
  await form.getByRole("textbox", { name: t.fields.title.label }).fill(title);
  await form.getByRole("textbox", { name: t.fields.body.label }).click();
  await page.keyboard.type("La compagnia accetta il patto con Mira.");
  await visible.click();
  await form.getByRole("button", { name: t.form.createButton }).click();
  await expect(form).toHaveCount(0);

  const entry = diary
    .getByTestId("session-note")
    .filter({ has: page.getByRole("heading", { name: title }) });
  await expect(entry).toContainText(t.list.hidden);
  await expect(entry).toContainText("La compagnia accetta il patto");

  await page.reload();
  await page.waitForLoadState("networkidle");
  await expect(entry).toContainText(t.list.hidden);
  await entry.getByRole("button", { name: t.list.open }).click();
  await expect(entry.getByRole("button", { name: t.list.close })).toBeVisible();

  // Edit in the entry's own row: share it with the players again.
  await entry.getByRole("button", { name: messages.common.table.edit }).click();
  const editForm = diary.getByTestId("session-note-form");
  await expect(
    editForm.getByRole("textbox", { name: t.fields.title.label })
  ).toHaveValue(title);
  await editForm
    .getByRole("checkbox", { name: t.fields.visibleToPlayers.label })
    .click();
  await editForm.getByRole("button", { name: t.form.editButton }).click();
  await expect(editForm).toHaveCount(0);
  await expect(entry).not.toContainText(t.list.hidden);

  // Delete asks first.
  await entry
    .getByRole("button", { name: messages.common.form.delete })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("button", { name: messages.common.form.delete })
    .click();
  await expect(entry).toHaveCount(0);
});
