import { test, expect } from "@playwright/test";

import messages from "@/messages/it.json";

import {
  addPlayerToCampaign,
  createPlayerAccount,
  deleteAccountIfPresent,
  signIn,
  signedOutPage,
} from "./helpers/accounts";
import { addDiaryEntry, deleteDiaryEntryIfPresent } from "./helpers/diary";
import { ensureCampaignPath } from "./helpers/ensureCampaign";

const t = messages.sessionNote;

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
  await addDiaryEntry(page, campaign, {
    title: shared,
    body: "La compagnia accetta il patto al molo.",
    shared: true,
  });
  await addDiaryEntry(page, campaign, {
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
    await deleteDiaryEntryIfPresent(page, campaign, shared);
    await deleteDiaryEntryIfPresent(page, campaign, hidden);
    await deleteAccountIfPresent(page, name);
  }
});
