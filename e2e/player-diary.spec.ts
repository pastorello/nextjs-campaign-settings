import { test, expect, type Page } from "@playwright/test";

import messages from "@/messages/it.json";

import {
  addPlayerToCampaign,
  createPlayerAccount,
  deleteAccountIfPresent,
  signIn,
  signedOutPage,
} from "./helpers/accounts";
import { ensureCampaignPath } from "./helpers/ensureCampaign";

const t = messages.sessionNote;

/** Adds a diary entry on the campaign's "Note" tab, shared or not. */
async function addEntry(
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
async function deleteEntryIfPresent(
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

/**
 * SPEC-039 T3b (§5.4): a player reads their campaign's diary from
 * "Diario" in their navigation — the entries the DM shared, read-only —
 * and an entry with "Visibile ai giocatori" off is absent, from the page
 * and from its payload.
 */
test("a player reads the shared entries of their campaign's diary", async ({
  page,
  browser,
}) => {
  test.slow();
  const stamp = Date.now();
  const name = `E2E Diary Player ${stamp}`;
  const email = `e2e-diary-player-${stamp}@example.test`;
  const password = "diary secret";
  const shared = `E2E Diario condiviso ${stamp}`;
  const hidden = `E2E Diario nascosto ${stamp}`;

  const campaign = await ensureCampaignPath(page);
  await createPlayerAccount(page, { name, email, password });
  await addPlayerToCampaign(page, name);
  await addEntry(page, campaign, {
    title: shared,
    body: "La compagnia accetta il patto al molo.",
    shared: true,
  });
  await addEntry(page, campaign, {
    title: hidden,
    body: "Il faro era spento di proposito.",
    shared: false,
  });

  const player = await signedOutPage(browser);
  try {
    await signIn(player, email, password);
    await expect(player).toHaveURL(/\/dashboard\/dnd5e$/);

    await player
      .getByRole("link", { name: messages.common.nav.diary })
      .first()
      .click();
    await expect(player).toHaveURL(/\/dashboard\/dnd5e\/diary$/);
    await player.waitForLoadState("networkidle");

    const entry = player
      .getByTestId("session-note")
      .filter({ has: player.getByRole("heading", { name: shared }) });
    await expect(entry).toContainText("La compagnia accetta il patto");
    await entry.getByRole("button", { name: t.list.open }).click();
    await expect(
      entry.getByRole("button", { name: t.list.close })
    ).toBeVisible();

    // Read-only: no DM action anywhere on the page.
    for (const action of [
      t.list.addButton,
      messages.common.table.edit,
      messages.common.form.delete,
    ]) {
      await expect(player.getByRole("button", { name: action })).toHaveCount(0);
    }

    // The hidden entry is not on the page, nor in what the server sent.
    await expect(player.getByText(hidden)).toHaveCount(0);
    expect(await player.content()).not.toContain(hidden);
    expect(await player.content()).not.toContain("spento di proposito");

    // The DM's "Note" tab stays the DM's.
    const notes = await player.goto(`${campaign}?tab=notes`);
    expect(notes?.status()).toBe(403);
  } finally {
    await player.context().close();
    await deleteEntryIfPresent(page, campaign, shared);
    await deleteEntryIfPresent(page, campaign, hidden);
    await deleteAccountIfPresent(page, name);
  }
});
