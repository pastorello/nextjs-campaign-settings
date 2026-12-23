import { test, expect } from "@playwright/test";

import messages from "@/messages/it.json";

import {
  addPlayerToCampaign,
  createPlayerAccount,
  deleteAccountIfPresent,
  signIn,
  signedOutPage,
} from "./helpers/accounts";
import { ensureCampaign } from "./helpers/ensureCampaign";
import { createNpc, deleteNpcIfPresent } from "./helpers/npcs";

/**
 * SPEC-022 T8b (R2): a player's NPC list holds the NPCs revealed to their
 * campaign. A hidden one is absent from the page and from its payload, and
 * the card offers no DM action.
 */
test("a player sees the NPCs revealed to their campaign, and not the others", async ({
  page,
  browser,
}) => {
  test.slow();
  const stamp = Date.now();
  const name = `E2E Records Player ${stamp}`;
  const email = `e2e-records-player-${stamp}@example.test`;
  const password = "records secret";
  const shown = `E2E shown NPC ${stamp}`;
  const hidden = `E2E hidden NPC ${stamp}`;

  const campaign = await ensureCampaign(page);
  await createPlayerAccount(page, { name, email, password });
  await addPlayerToCampaign(page, name);
  await createNpc(page, shown, campaign);
  await createNpc(page, hidden, null);

  const player = await signedOutPage(browser);
  try {
    await signIn(player, email, password);
    await expect(player).toHaveURL(/\/dashboard\/dnd5e$/);

    const response = await player.goto(
      `/dashboard/dnd5e/npc?query=${encodeURIComponent(`E2E`)}`
    );
    expect(response?.status()).toBe(200);
    await expect(player.getByText(shown, { exact: true })).toBeVisible();
    await expect(player.getByText(hidden, { exact: true })).toHaveCount(0);
    expect(await player.content()).not.toContain(hidden);

    // The search finds the one the campaign was shown, and not the other
    // (R10, T8c).
    await player.goto(
      `/dashboard/dnd5e/search?query=${encodeURIComponent(String(stamp))}`
    );
    await expect(player.getByText(shown, { exact: true })).toBeVisible();
    expect(await player.content()).not.toContain(hidden);
    await player.goto(
      `/dashboard/dnd5e/npc?query=${encodeURIComponent(`E2E`)}`
    );

    // The quick-reference panel is the DM's alone: no pin toggle on a
    // player's list (SPEC-040 §5.5).
    await expect(player.getByTestId("pin-toggle")).toHaveCount(0);
    // Nor a header button, and `p` opens nothing (T4).
    await expect(player.getByTestId("quick-reference-button")).toHaveCount(0);
    await player.keyboard.press("p");
    await expect(player.getByRole("dialog")).toHaveCount(0);

    // A player reads where an NPC is; assigning it is the DM's.
    await expect(
      player.getByRole("button", {
        name: messages.common.location.unknown,
      })
    ).toHaveCount(0);

    // The admin list stays the DM's.
    const admin = await player.goto("/dashboard/dnd5e/admin/npc");
    expect(admin?.status()).toBe(403);
  } finally {
    await player.context().close();
    await deleteNpcIfPresent(page, shown);
    await deleteNpcIfPresent(page, hidden);
    await deleteAccountIfPresent(page, name);
  }
});
