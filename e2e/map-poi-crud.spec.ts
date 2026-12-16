import { test, expect } from "@playwright/test";
import messages from "@/messages/it.json";

import { chooseFromContextMenu } from "./helpers/mapContextMenu";

// The POI panel's rows, not the map's place list (SPEC-038 T6), which lists
// the same title as a button too.
const OUTSIDE_PLACE_LIST = "div:not([data-testid='map-place-list'] div)";

/**
 * TD-46 (first sub-slice, see docs/TECH_DEBT.md): the "My Places" POI panel's
 * own add/edit/delete flow.
 *
 * POIs are rows in Postgres (TD-14 / SPEC-002), not `localStorage` — this
 * writes and deletes a real row like the other CRUD specs. The panel's
 * "Linked entity" selector (TD-14's landmark-to-entity link, tested by the
 * now-removed `map-poi-link.spec.ts`) was removed by SPEC-008 T8 — the new
 * landmark-only `poi` table has no columns left for that link — so saving a
 * POI here no longer has a link step at all.
 */
test.describe("POI panel CRUD", () => {
  test("a POI can be added, edited, and deleted from the list panel", async ({
    page,
  }) => {
    const title = `E2E POI CRUD ${Date.now()}`;
    const updatedTitle = `${title} updated`;

    await page.goto("/dashboard/dnd5e/geography");
    const map = page.locator(".leaflet-container");
    await expect(map).toBeVisible();

    // Add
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

    const listItem = page.locator("button", { hasText: title }).first();
    await expect(listItem).toBeVisible();

    // Edit
    const row = page.locator(OUTSIDE_PLACE_LIST, { has: listItem }).last();
    await row.hover();
    await row.getByTitle(messages.geography.poiPanel.item.edit).click();
    const titleInput = page.getByPlaceholder(
      messages.geography.poiPanel.placeholders.placeName
    );
    await titleInput.fill(updatedTitle);
    await page
      .getByRole("button", { name: messages.geography.poiPanel.save.update })
      .click();

    const updatedItem = page
      .locator("button", { hasText: updatedTitle })
      .first();
    await expect(updatedItem).toBeVisible();
    await expect(
      page.locator("button", { hasText: title, hasNotText: "updated" })
    ).toHaveCount(0);

    // Delete
    const updatedRow = page
      .locator(OUTSIDE_PLACE_LIST, { has: updatedItem })
      .last();
    await updatedRow.hover();
    await updatedRow
      .getByTitle(messages.geography.poiPanel.item.delete)
      .click();
    await expect(updatedItem).toHaveCount(0);
  });
});
