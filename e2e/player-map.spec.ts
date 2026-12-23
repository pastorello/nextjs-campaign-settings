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
import {
  addLandmark,
  deleteLandmark,
  openMap,
  openPopover,
  revealLandmark,
  revealRoot,
} from "./helpers/revealedMap";

const t = messages.geography;

/**
 * SPEC-022 T7 (R8, R11): a player's map holds what their campaign has been
 * shown, read only. Nothing is shown until the root is revealed; then a
 * revealed landmark appears and a hidden one does not.
 */
test("a player sees the places revealed to their campaign, and nothing else", async ({
  page,
  browser,
}) => {
  test.slow();
  const stamp = Date.now();
  const name = `E2E Map Player ${stamp}`;
  const email = `e2e-map-player-${stamp}@example.test`;
  const password = "map secret";
  const shown = `E2E shown ${stamp}`;
  const hidden = `E2E hidden ${stamp}`;

  const campaign = await ensureCampaign(page);
  await createPlayerAccount(page, { name, email, password });
  await addPlayerToCampaign(page, name);

  await openMap(page);
  const mapImage = await page
    .locator("img.leaflet-image-layer")
    .first()
    .getAttribute("src");
  expect(mapImage).toMatch(/^\/api\/maps\/.+\/image$/);
  await addLandmark(page, shown, { x: 420, y: 260 });
  await addLandmark(page, hidden, { x: 520, y: 320 });
  await revealLandmark(page, shown, campaign);

  const player = await signedOutPage(browser);
  try {
    // The root is revealed to nobody yet: nothing to see, not even the
    // root's map image.
    await signIn(player, email, password);
    await expect(player).toHaveURL(/\/dashboard\/dnd5e$/);
    await player.goto("/dashboard/dnd5e/geography");
    await expect(
      player.getByText(t.player.nothingRevealed.replace("{campaign}", campaign))
    ).toBeVisible();
    expect((await player.request.get(mapImage!)).status()).toBe(404);

    await revealRoot(page, campaign, true);

    await openMap(player);
    await expect(
      player.getByRole("button", { name: shown, exact: true })
    ).toBeVisible();
    await expect(
      player.getByRole("button", { name: hidden, exact: true })
    ).toHaveCount(0);
    expect((await player.request.get(mapImage!)).status()).toBe(200);

    // Read only: no options menu, and a popover that changes nothing.
    await expect(
      player.getByRole("button", { name: t.mapOptions.trigger })
    ).toHaveCount(0);
    const popover = await openPopover(player, shown);
    await expect(
      popover.getByRole("button", { name: t.popover.reveal })
    ).toHaveCount(0);
    await expect(
      popover.getByRole("button", { name: t.popover.remove, exact: true })
    ).toHaveCount(0);

    // A deep link to a place the campaign cannot see is a 404.
    const missing = await player.goto(
      "/dashboard/dnd5e/geography?place=999999999"
    );
    expect(missing?.status()).toBe(404);

    // The rules of the campaign's system, and nothing of another (T8).
    const spells = await player.goto("/dashboard/dnd5e/spells");
    expect(spells?.status()).toBe(200);
    const otherSystem = await player.goto("/dashboard/daggerheart/domains");
    expect(otherSystem?.status()).toBe(404);
  } finally {
    await player.context().close();
    await revealRoot(page, campaign, false);
    await deleteLandmark(page, shown);
    await deleteLandmark(page, hidden);
    await deleteAccountIfPresent(page, name);
  }
});
