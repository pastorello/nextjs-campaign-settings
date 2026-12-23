import { expect, type Page } from "@playwright/test";

import messages from "@/messages/it.json";

import { chooseFromContextMenu } from "./mapContextMenu";

const t = messages.geography;

/** Opens a system's map and waits for its camera to settle. */
export async function openMap(
  page: Page,
  system: "dnd5e" | "daggerheart" = "dnd5e"
) {
  await page.goto(`/dashboard/${system}/geography`);
  await expect(page.locator(".leaflet-container")).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(300);
}

/** A landmark on the map in view, through the context menu. */
export async function addLandmark(
  page: Page,
  title: string,
  at: { x: number; y: number }
) {
  await chooseFromContextMenu(page, at, t.contextMenu.addPlace.trigger);
  await page.getByPlaceholder(t.poiPanel.placeholders.placeName).fill(title);
  await page.getByRole("button", { name: t.poiPanel.save.save }).click();
  await page
    .getByRole("button", { name: t.poiPanel.close, exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: title, exact: true })
  ).toBeVisible();
}

/**
 * Opens a landmark's popover; a click before the map settles is retried.
 *
 * The click is dispatched on the marker itself, not at its place on screen
 * (TD-191): every run puts its landmarks at the same points, so on a local
 * database a marker an interrupted run left there can cover this one, and a
 * pointer click never reaches it. `map-landmark-popover.spec.ts` clicks
 * markers with the pointer.
 */
export async function openPopover(page: Page, title: string) {
  const popover = page.getByRole("dialog", { name: title, exact: true });
  await expect(async () => {
    await page
      .getByRole("button", { name: title, exact: true })
      .dispatchEvent("click");
    await expect(popover).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 10_000 });
  return popover;
}

/** Ticks or unticks one campaign in the reveal dialog that is open. */
async function setRevealed(page: Page, campaign: string, revealed: boolean) {
  const box = page.getByRole("checkbox", { name: campaign, exact: true });
  await box.setChecked(revealed);
  await expect(box).toBeChecked({ checked: revealed });
  await page
    .getByRole("dialog")
    .filter({ has: box })
    .getByRole("button", { name: t.revealDialog.close, exact: true })
    .click();
}

/** Reveals a landmark of the map in view to a campaign, from its popover. */
export async function revealLandmark(
  page: Page,
  title: string,
  campaign: string
) {
  const popover = await openPopover(page, title);
  await popover.getByRole("button", { name: t.popover.reveal }).click();
  await setRevealed(page, campaign, true);
  await page.keyboard.press("Escape");
}

/** The root map's own reveal, from the map options menu (SPEC-022 T7). */
export async function revealRoot(
  page: Page,
  campaign: string,
  revealed: boolean
) {
  await openMap(page);
  await page.getByRole("button", { name: t.mapOptions.trigger }).click();
  await page.getByRole("button", { name: t.popover.reveal }).click();
  await setRevealed(page, campaign, revealed);
}

/** Deletes a landmark of the root map, if it is there. */
export async function deleteLandmark(page: Page, title: string) {
  await openMap(page);
  const marker = page.getByRole("button", { name: title, exact: true });
  if (!(await marker.count())) return;
  const popover = await openPopover(page, title);
  await popover
    .getByRole("button", { name: t.popover.remove, exact: true })
    .click();
  await page
    .getByRole("radio", { name: t.removeLandmark.outcomes.deleteLabel })
    .click();
  await page.getByRole("button", { name: t.removeLandmark.confirm }).click();
  await expect(marker).toHaveCount(0);
}
