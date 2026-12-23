import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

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
import {
  addLandmark,
  deleteLandmark,
  revealLandmark,
  revealRoot,
} from "./helpers/revealedMap";

const t = messages.geography;

/**
 * SPEC-022 T9: the DM reveals a place to one of two campaigns and an NPC to
 * the other; a player in both switches between them and sees each
 * campaign's share, and nothing of the other's.
 */
test("a player in two campaigns switches between them and sees each one's share", async ({
  page,
  browser,
}) => {
  test.slow();
  const stamp = Date.now();
  const name = `E2E Journey Player ${stamp}`;
  const email = `e2e-journey-${stamp}@example.test`;
  const password = "journey secret";
  const landmark = `E2E journey landmark ${stamp}`;
  const npc = `E2E journey NPC ${stamp}`;

  const fiveE = await ensureCampaign(page, "dnd5e");
  const daggerheart = await ensureCampaign(page, "daggerheart");
  await createPlayerAccount(page, { name, email, password });
  await addPlayerToCampaign(page, name, "dnd5e");
  await addPlayerToCampaign(page, name, "daggerheart");

  // The place goes to the 5e campaign: the root, then a landmark on it.
  await revealRoot(page, fiveE, true);
  await addLandmark(page, landmark, { x: 440, y: 280 });
  await revealLandmark(page, landmark, fiveE);

  // The NPC goes to the Daggerheart campaign.
  await createNpc(page, npc, daggerheart);

  const player = await signedOutPage(browser);
  try {
    await signIn(player, email, password);
    await expect(player).toHaveURL(/\/dashboard\/(dnd5e|daggerheart)$/);
    // Styled on a desktop (the DM's choice, 2026-12-16), so a listbox.
    const selector = player.getByRole("button", {
      name: messages.common.nav.campaignSelector,
    });
    await expect(selector).toBeVisible();

    // The sidebar, with the campaign selector, passes an axe scan.
    await player.waitForLoadState("networkidle");
    const scan = await new AxeBuilder({ page: player })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(scan.violations.map((violation) => violation.id)).toEqual([]);

    // The 5e campaign: the landmark, not the NPC.
    await selector.click();
    await player.getByRole("option", { name: fiveE, exact: true }).click();
    await player.waitForURL("**/dashboard/dnd5e/geography");
    await expect(
      player.getByRole("button", { name: landmark, exact: true })
    ).toBeVisible();
    await player.goto(
      `/dashboard/dnd5e/npc?query=${encodeURIComponent(String(stamp))}`
    );
    expect(await player.content()).not.toContain(npc);

    // The Daggerheart campaign: the NPC, and no place at all.
    await selector.click();
    await player
      .getByRole("option", { name: daggerheart, exact: true })
      .click();
    await player.waitForURL("**/dashboard/daggerheart/geography");
    await expect(
      player.getByText(
        t.player.nothingRevealed.replace("{campaign}", daggerheart)
      )
    ).toBeVisible();
    expect(await player.content()).not.toContain(landmark);
    await player.goto(
      `/dashboard/daggerheart/npc?query=${encodeURIComponent(String(stamp))}`
    );
    await expect(player.getByText(npc, { exact: true })).toBeVisible();
  } finally {
    await player.context().close();
    await revealRoot(page, fiveE, false);
    await deleteLandmark(page, landmark);
    await deleteNpcIfPresent(page, npc);
    await deleteAccountIfPresent(page, name);
  }
});
