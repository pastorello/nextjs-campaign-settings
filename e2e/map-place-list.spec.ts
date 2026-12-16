import { test, expect } from "@playwright/test";
import messages from "@/messages/it.json";

import { chooseFromContextMenu } from "./helpers/mapContextMenu";

const list = messages.geography.placeList;

/**
 * SPEC-038 T6: the map's place list. A landmark added to the map is listed
 * beside it; the filter finds it, and choosing it opens the same popover a
 * click on its marker does. The test removes the landmark it made.
 */
test("a place chosen in the side list opens its popover", async ({ page }) => {
  const title = `E2E place list ${Date.now()}`;

  await page.goto("/dashboard/dnd5e/geography");
  await expect(page.locator(".leaflet-container")).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(300);

  await chooseFromContextMenu(
    page,
    { x: 400, y: 250 },
    messages.geography.contextMenu.addPlace.trigger
  );
  await page
    .getByPlaceholder(messages.geography.poiPanel.placeholders.placeName)
    .fill(title);
  await page
    .getByRole("button", { name: messages.geography.poiPanel.save.save })
    .click();
  await page
    .getByRole("button", {
      name: messages.geography.poiPanel.close,
      exact: true,
    })
    .click();

  const placeList = page.getByRole("complementary", { name: list.title });
  await placeList.getByRole("searchbox", { name: list.filter }).fill(title);
  const row = placeList.getByRole("button", { name: new RegExp(title) });
  await expect(placeList.getByRole("button")).toHaveCount(1);

  // The click waits for the create's row id, as a marker click does.
  const popover = page.getByRole("dialog", { name: title, exact: true });
  await expect(async () => {
    await row.click();
    await expect(popover).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 10_000 });
  await expect(row).toHaveAttribute("aria-current", "true");

  // Restore: delete the landmark from its popover.
  await popover
    .getByRole("button", {
      name: messages.geography.popover.remove,
      exact: true,
    })
    .click();
  await page
    .getByRole("radio", {
      name: messages.geography.removeLandmark.outcomes.deleteLabel,
    })
    .click();
  await page
    .getByRole("button", { name: messages.geography.removeLandmark.confirm })
    .click();
  await expect(popover).not.toBeVisible();
  // The list no longer holds it ("no match", or "no places" on a map that
  // had only this one).
  await expect(row).toHaveCount(0);
});
