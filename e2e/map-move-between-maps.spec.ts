import { test, expect, type Locator } from "@playwright/test";
import messages from "@/messages/it.json";

import {
  chooseFromContextMenu,
  openContextMenu,
} from "./helpers/mapContextMenu";
import { chooseRowAction, ROW_ACTION } from "./helpers/rowActions";

/**
 * SPEC-017 T11 — the capability the whole spec exists for: **moving a place
 * from one map to another**, which the application could not do at all.
 * "Posiziona luogo" offered only the children of the map in view, so a place
 * parked under the wrong parent was stuck there for good.
 *
 * The flow this walks is the one a DM walks: un-place the thing, open the
 * other map, pick it out of the pool. Nothing here reaches around the app to
 * seed a row — every state it needs is reached through the UI, which is why
 * the setup is long.
 *
 * **Everything happens inside a workspace place of its own, deleted at the
 * end, and that is not tidiness.** The suite is serial against one database,
 * so whatever a spec leaves on the root map is still there for the next one:
 * the first version of this test built its two maps on the root and broke
 * `map-place-repositioning`, whose drag needs the ground it works on to be
 * clear (the same failure shape TD-101 documents). Deleting the workspace
 * sends its two children up to the root *without positions* (SPEC-010 rule
 * 2), so what survives this test is pool rows, which occlude nothing.
 *
 * It also proves the invariant no unit test can prove end to end
 * (ADR-0010): an NPC standing at a landmark carries that landmark's zone, so
 * when the landmark changes map the NPC's own `zoneId` has to follow. The
 * proof is the admin list's location filter, which keys on `zoneId` — the
 * *column* would not do, since it displays the landmark's title and that
 * never changes.
 *
 * **Why the cycle refusal (T5) is not here.** It is unreachable from the UI
 * by design: T9 leaves a map's own ancestors out of the picker, so the DM is
 * never offered the pick that would be refused. Reaching the refusal through
 * the UI would mean opening an unplaced ancestor's map from cross-entity
 * search — SPEC-011's path, not this one. The rule is covered where it
 * lives: `checkTreePlacement.test.ts` for the rule, `placeZone.test.ts` for
 * the refusal, `WorldMap.test.tsx` for the rows never being offered.
 */
const PNG_FILE = {
  name: "region.png",
  mimeType: "image/png",
  buffer: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
};

const locationModal = messages.common.locationModal;
const formSelectButton = (dialog: Locator, index: number) =>
  dialog.getByTestId("form-select").nth(index).getByRole("button");

test.describe("moving a place from one map to another (SPEC-017)", () => {
  test("moves a landmark to another map, and the NPC standing at it follows", async ({
    page,
  }) => {
    // The longest walk in the suite: about 20 s warm and 30 s on a server
    // still compiling, which is the default budget, so a cold run timed out
    // with nothing wrong.
    test.setTimeout(90_000);
    const stamp = Date.now();
    const workspaceTitle = `E2E move workspace ${stamp}`;
    const npcName = `E2E move npc ${stamp}`;
    const fromTitle = `E2E move from ${stamp}`;
    const toTitle = `E2E move to ${stamp}`;
    const landmarkTitle = `E2E move landmark ${stamp}`;

    // 1. An NPC to stand at the landmark.
    await page.goto("/dashboard/dnd5e/admin/npc");
    await page
      .getByRole("link", { name: messages.npc.page.newItemButton })
      .click();
    await expect(
      page.getByRole("heading", { name: messages.npc.form.createTitle })
    ).toBeVisible();
    await page.getByLabel(messages.common.fields.name.label).fill(npcName);
    await page
      .getByRole("button", { name: messages.npc.form.createButton })
      .click();
    await page.waitForURL("**/dashboard/dnd5e/admin/npc");

    // 2. Two maps to move between, both children of the root.
    await page.goto("/dashboard/dnd5e/geography");
    const map = page.locator(".leaflet-container");
    await expect(map).toBeVisible();
    // The image overlay's interim-then-corrective refit (TD-81/TD-87) has to
    // settle before anything coordinate-sensitive, as `map-unplace` documents.
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(300);

    const landmarkMarkers = page.locator(".custom-poi-marker");

    // A navigable marker is a button named by its place's title since TD-133
    // (`makeKeyboardActivatable`), so each region is reached by name. It used
    // to be reached by its index in a count taken on arrival, and that count
    // was the flake (TD-151): read before the map just entered had swapped
    // in its own markers, it counted the parent's.
    const regionMarker = (title: string) =>
      page
        .locator(".leaflet-marker-pane")
        .getByRole("button", { name: title, exact: true });

    const addRegion = async (title: string, at: { x: number; y: number }) => {
      await chooseFromContextMenu(
        page,
        at,
        messages.geography.contextMenu.addPlace.trigger
      );
      await page
        .locator("label", { hasText: messages.geography.poiPanel.fields.kind })
        .locator("xpath=following-sibling::select[1]")
        .selectOption("region");
      await page
        .getByLabel(messages.geography.poiPanel.fields.mapImage, {
          exact: true,
        })
        .setInputFiles(PNG_FILE);
      await page
        .getByPlaceholder(messages.geography.poiPanel.placeholders.placeName)
        .fill(title);
      await page
        .getByRole("button", { name: messages.geography.poiPanel.save.save })
        .click();
      await expect(regionMarker(title)).toBeVisible();
      // The panel stays open over the map's left edge; leave it open and the
      // marker just created is occluded and unclickable.
      await page
        .getByRole("button", {
          name: messages.geography.poiPanel.close,
          exact: true,
        })
        .click();
    };

    const goUp = async () => {
      await page.getByRole("button", { name: messages.geography.up }).click();
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(300);
    };

    // Arrival is the page's own heading naming the place, not a pause: the
    // map's markers load after the navigation, which `networkidle` does not
    // wait for once the page has loaded.
    const descendInto = async (title: string) => {
      await regionMarker(title).click();
      const target = page.getByRole("dialog", { name: title, exact: true });
      await expect(target).toBeVisible();
      await target
        .getByRole("button", { name: messages.geography.popover.openMap })
        .click();
      await expect(
        page.getByRole("heading", { level: 1, name: title, exact: true })
      ).toBeVisible();
      await expect(map).toBeVisible();
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(300);
    };

    // One marker on the root map, and it does not stay: everything else is
    // built inside it.
    await addRegion(workspaceTitle, { x: 500, y: 200 });
    await descendInto(workspaceTitle);

    await addRegion(fromTitle, { x: 500, y: 200 });
    // Inside the map's 500px image, which SPEC-037's header centres further
    // right than the sidebar did (it spans x 342–842 at 1280×720).
    await addRegion(toTitle, { x: 700, y: 360 });

    // 3. A landmark on the first map.
    await descendInto(fromTitle);
    await chooseFromContextMenu(
      page,
      { x: 420, y: 260 },
      messages.geography.contextMenu.addPlace.trigger
    );
    await page
      .getByPlaceholder(messages.geography.poiPanel.placeholders.placeName)
      .fill(landmarkTitle);
    await page
      .getByRole("button", { name: messages.geography.poiPanel.save.save })
      .click();
    await page
      .getByRole("button", {
        name: messages.geography.poiPanel.close,
        exact: true,
      })
      .click();
    await expect(landmarkMarkers).toHaveCount(1);

    // 4. Stand the NPC at that landmark — zone *and* landmark, which is the
    //    pair ADR-0010 requires to stay in agreement.
    await page.goto(
      `/dashboard/dnd5e/admin/npc?query=${encodeURIComponent(npcName)}`
    );
    const row = page.getByRole("row").filter({ hasText: npcName });
    await expect(row).toBeVisible();
    await chooseRowAction(page, row, ROW_ACTION.place);
    const assignDialog = page.getByRole("dialog");
    await formSelectButton(assignDialog, 0).click();
    await assignDialog.getByRole("option", { name: fromTitle }).click();
    await formSelectButton(assignDialog, 1).click();
    await assignDialog.getByRole("option", { name: landmarkTitle }).click();
    await assignDialog
      .getByRole("button", { name: messages.common.form.save })
      .click();
    await expect(assignDialog).toHaveCount(0);

    // 5. Un-place the landmark (SPEC-017 T10) — the pool's only door for a
    //    landmark, and the first half of a move.
    await page.goto("/dashboard/dnd5e/geography");
    await expect(map).toBeVisible();
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(300);
    await descendInto(workspaceTitle);
    await descendInto(fromTitle);

    const landmarkPopover = page.getByRole("dialog", {
      name: landmarkTitle,
      exact: true,
    });
    await expect(async () => {
      await landmarkMarkers.last().click();
      await expect(landmarkPopover).toBeVisible({ timeout: 500 });
    }).toPass({ timeout: 10_000 });
    // SPEC-023: un-placing is reached through the same one question as the
    // delete, as the outcome that destroys nothing. The trigger is matched
    // exactly — an entity row's "Rimuovi {name} da questo luogo" contains
    // it as a substring.
    await landmarkPopover
      .getByRole("button", {
        name: messages.geography.popover.remove,
        exact: true,
      })
      .click();
    await page
      .getByRole("radio", {
        name: messages.geography.removeLandmark.outcomes.unplaceLabel,
      })
      .click();
    await page
      .getByRole("button", {
        name: messages.geography.removeLandmark.confirmUnplace,
      })
      .click();
    await expect(landmarkMarkers).toHaveCount(0);

    // 6. Up, then into the *other* map, and the pool offers it there — the
    //    whole point: before this spec, that list held only this map's own
    //    children and the landmark was unreachable from here.
    await goUp();
    await descendInto(toTitle);

    const menu = await openContextMenu(page, { x: 400, y: 300 });
    await menu
      .getByRole("button", {
        name: messages.geography.contextMenu.positionPlace.trigger,
      })
      .click();
    await expect(menu.getByText(landmarkTitle)).toBeVisible();
    // Named where it comes from, before the click that moves it (T9).
    await expect(
      menu.getByText(`da «${fromTitle}»`, { exact: false })
    ).toBeVisible();

    await menu.getByText(landmarkTitle).click();

    // 7. It is on this map now. A landmark renders only on the map of its
    //    own zone (`fetchPlaceChildren` reads `poi.zoneId`), so the marker
    //    being here *is* the tree edge having been rewritten.
    await expect(landmarkMarkers).toHaveCount(1);

    // 8. Put the root map back the way it was found. Its children lose
    //    their positions rather than being deleted (SPEC-010 rule 2), which
    //    is all this needs: a pool row is invisible to every other spec,
    //    where a marker is not.
    await goUp();
    await goUp();
    await regionMarker(workspaceTitle).click();
    const workspacePopover = page.getByRole("dialog", {
      name: workspaceTitle,
      exact: true,
    });
    await expect(workspacePopover).toBeVisible();
    await workspacePopover
      .getByRole("button", {
        name: messages.geography.popover.remove,
        exact: true,
      })
      .click();
    // One question, two named outcomes (SPEC-023): the entry only
    // asks, so the destructive answer has to be picked before it
    // can be confirmed.
    await page
      .getByRole("radio", {
        name: messages.geography.removePlace.outcomes.deleteLabel,
      })
      .click();
    await page
      .getByRole("button", { name: messages.geography.removePlace.confirm })
      .click();
    await expect(regionMarker(workspaceTitle)).toHaveCount(0);

    // 9. And the NPC came with it. The location *column* would not prove
    //    this — it shows the landmark's title, which never changed — but the
    //    filter keys on `zoneId`, so the NPC can only appear under the new
    //    map if `placeLandmark` carried it there (ADR-0010, SPEC-017 T6).
    await page.goto("/dashboard/dnd5e/admin/npc");
    const zoneFilter = page.getByLabel(locationModal.zoneLabel);
    await zoneFilter.selectOption({ label: toTitle });
    const npcRow = page.getByRole("row").filter({ hasText: npcName });
    await expect(npcRow).toBeVisible();

    // And the same assertion the other way round, so the one above cannot
    // pass by the filter having quietly done nothing: under the map the
    // landmark *left*, the NPC is gone.
    await zoneFilter.selectOption({ label: fromTitle });
    await expect(npcRow).toHaveCount(0);
  });
});
