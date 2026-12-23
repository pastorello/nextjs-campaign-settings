import { expect, type Page } from "@playwright/test";

import messages from "@/messages/it.json";

const t = messages.sessionNote;

/** Adds a diary entry on the campaign's "Note" tab, shared or not. */
export async function addDiaryEntry(
  page: Page,
  campaign: string,
  { title, body, shared }: { title: string; body: string; shared: boolean }
) {
  await page.goto(`${campaign}?tab=notes`);
  // The form is client-side; a click before hydration is lost.
  await page.waitForLoadState("networkidle");
  const diary = page.getByTestId("session-notes");
  await diary.getByRole("button", { name: t.list.addButton }).first().click();
  const form = diary.getByTestId("session-note-form");
  await form.getByRole("textbox", { name: t.fields.title.label }).fill(title);
  await form.getByRole("textbox", { name: t.fields.body.label }).click();
  await page.keyboard.type(body);
  if (!shared) {
    await form
      .getByRole("checkbox", { name: t.fields.visibleToPlayers.label })
      .click();
  }
  await form.getByRole("button", { name: t.form.createButton }).click();
  await expect(form).toHaveCount(0);
  await expect(
    diary.getByRole("heading", { name: title, exact: true })
  ).toBeVisible();
}

/** Deletes the DM's entry titled `title`, if it is on the first page. */
export async function deleteDiaryEntryIfPresent(
  page: Page,
  campaign: string,
  title: string
) {
  await page.goto(`${campaign}?tab=notes`);
  await page.waitForLoadState("networkidle");
  const entry = page
    .getByTestId("session-note")
    .filter({ has: page.getByRole("heading", { name: title, exact: true }) });
  if (!(await entry.count())) return;
  await entry
    .getByRole("button", { name: messages.common.form.delete })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: messages.common.form.delete })
    .click();
  await expect(entry).toHaveCount(0);
}
