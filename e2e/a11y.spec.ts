import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

import messages from "@/messages/it.json";

import { ensureCampaignPath } from "./helpers/ensureCampaign";
import { chooseFromContextMenu } from "./helpers/mapContextMenu";
import { portraitPng } from "./helpers/portraitPng";
import {
  createDaggerheartFixture,
  daggerheartFixtureNames,
  deleteDaggerheartFixture,
  DAGGERHEART_FIXTURE_TIMEOUT,
} from "./helpers/daggerheart";
import { chooseRowAction, ROW_ACTION } from "./helpers/rowActions";

/**
 * Automated accessibility scan (TD-15).
 *
 * **This asserts zero violations now, not an allowlist.** When TD-24 wrote this
 * spec the app had never had an accessibility pass, so each page carried the
 * rule ids it was failing and the test only caught *new* kinds. Those are all
 * fixed, so the list is gone: any violation on any of these pages fails the
 * suite.
 *
 * What was in that list, and where it went:
 *
 * - `link-name` ×4 on every page — the sidebar's icon-only "manage" links, and
 *   later the pagination arrows. Both carry an `aria-label`.
 * - `button-name` ×3 on the admin lists — the icon-only sort controls, which
 *   now name the column they order by.
 * - `color-contrast` ×18–19 — white on `violet-500` measured 4.4:1 against the
 *   4.5:1 that 14px text needs, and white on `rose-500` measured 3.75:1. The
 *   primary and danger variants moved one step darker.
 * - `aria-toggle-field-name` — already gone by the time this pass started; it
 *   was a stale entry, which is exactly the failure mode an allowlist has.
 *
 * axe is not the whole story: it does not check that focus is *visible*, so
 * that has its own test below.
 */
const PAGES = [
  "/dashboard/dnd5e",
  // SPEC-032: the list renders cards or its empty state, either way.
  "/dashboard/dnd5e/campaign",
  "/dashboard/dnd5e/spells",
  "/dashboard/dnd5e/npc",
  "/dashboard/dnd5e/deities",
  "/dashboard/dnd5e/magicitems",
  "/dashboard/dnd5e/admin/spells",
  "/dashboard/dnd5e/admin/npc",
  "/dashboard/dnd5e/admin/deities",
  "/dashboard/dnd5e/admin/magicitems",
  // SPEC-019 T7: these two "new" forms already carry `ControlType.RichText`
  // fields unconditionally (spells' `description` and `upcast`; NPC's shared
  // `description` plus its four character fields) — the formatted-text
  // editor's toolbar renders on every create form, so no dedicated page was
  // added for it.
  "/dashboard/dnd5e/admin/spells/new",
  "/dashboard/dnd5e/admin/npc/new",
  // SPEC-014 T9: the calendar's world pages, in both views. They render
  // with or without events, so they need no fixture.
  "/dashboard/dnd5e/world/calendar",
  "/dashboard/dnd5e/world/history",
  "/dashboard/dnd5e/world/history?view=list",
  // The SRD attribution: static text and two external links, in a block
  // tagged `lang="en"` inside an Italian page.
  "/dashboard/dnd5e/credits",
  // SPEC-021 T1: the second system's home — the live switch and its
  // "Daggerheart™ Compatible" line, and a sidebar without the 5e catalogues.
  "/dashboard/daggerheart",
  // SPEC-021 T8: the Daggerheart lists, public and admin. They render with
  // or without rows; the card view and the class page need data, and are
  // scanned with a fixture at the end of this file.
  "/dashboard/daggerheart/domains",
  "/dashboard/daggerheart/domain-cards",
  "/dashboard/daggerheart/classes",
  "/dashboard/daggerheart/admin/domains",
  "/dashboard/daggerheart/admin/domain-cards",
  "/dashboard/daggerheart/admin/classes",
  "/dashboard/daggerheart/admin/subclasses",
  // SPEC-027: the heritage catalogues, and the ancestry form.
  "/dashboard/daggerheart/ancestries",
  "/dashboard/daggerheart/ancestries?view=cards",
  "/dashboard/daggerheart/admin/ancestries",
  "/dashboard/daggerheart/admin/ancestries/new",
  "/dashboard/daggerheart/communities",
  "/dashboard/daggerheart/communities?view=cards",
  "/dashboard/daggerheart/admin/communities",
  "/dashboard/daggerheart/admin/communities/new",
  // SPEC-028: the stat block lists and forms; the blocks themselves are
  // scanned with real rows by `daggerheart-adversaries.spec.ts` and
  // `daggerheart-environments.spec.ts`.
  "/dashboard/daggerheart/adversaries",
  "/dashboard/daggerheart/adversaries?view=cards",
  "/dashboard/daggerheart/admin/adversaries",
  "/dashboard/daggerheart/admin/adversaries/new",
  "/dashboard/daggerheart/environments",
  "/dashboard/daggerheart/environments?view=cards",
  "/dashboard/daggerheart/admin/environments",
  "/dashboard/daggerheart/admin/environments/new",
  // SPEC-029: the equipment lists and forms.
  "/dashboard/daggerheart/weapons",
  "/dashboard/daggerheart/weapons?view=cards",
  "/dashboard/daggerheart/admin/weapons",
  "/dashboard/daggerheart/admin/weapons/new",
  "/dashboard/daggerheart/armor",
  "/dashboard/daggerheart/armor?view=cards",
  "/dashboard/daggerheart/admin/armor",
  "/dashboard/daggerheart/admin/armor/new",
  "/dashboard/daggerheart/loot",
  "/dashboard/daggerheart/loot?view=cards",
  "/dashboard/daggerheart/admin/loot",
  "/dashboard/daggerheart/admin/loot/new",
  // SPEC-022 T2, T3: the DM's own account and the accounts page. The latter
  // always lists at least the signed-in DM.
  "/dashboard/dnd5e/account",
  "/dashboard/dnd5e/admin/accounts",
  // SPEC-033 T6: the setting import, before an archive is chosen.
  "/dashboard/dnd5e/import",
  // SPEC-022 T4: the logged-out DM sign-up, reachable signed in as well.
  "/signup",
];

for (const path of PAGES) {
  test(`${path} has no accessibility violations`, async ({ page }) => {
    await page.goto(path);

    // Scan a settled page. Without this the result depends on how much has
    // streamed in: an early run missed `button-name` entirely because the sort
    // controls had not rendered yet, and CI then failed on a violation that had
    // been there all along.
    await page.waitForLoadState("networkidle");

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    const summary = results.violations.map(
      (violation) => `${violation.id} (${violation.nodes.length} nodes)`
    );

    expect(summary, `axe violations on ${path}`).toEqual([]);
  });
}

/**
 * SPEC-013 T10: the campaign and adventure pages. These two cannot join
 * `PAGES` above — what they render depends on data (the campaign page needs
 * a real campaign id in the URL; the adventure page, an adventure's) — so this test builds its fixtures first,
 * idempotently, the same way `world.setup.ts` does for the root place: the
 * campaign has no delete action (T6, deliberate), so the first run creates
 * "E2E Campaign" and every later run finds it already there.
 *
 * Each page is scanned with its add-forms open, so the scan covers the
 * bespoke forms (ADR-0011) as well as the lists: the ladder plus
 * `AdventureForm` on the campaign page; `BudgetPanel`, a scene row with its
 * check-off control, plus `SceneForm`/`SceneCreatureForm`/`LootForm` on the
 * adventure page. Not covered: the edit variants of the forms (same
 * components, same inputs, different initial values) and rows in the
 * creature/loot lists (same row controls the scene list's scan covers).
 */
test("campaign and adventure pages have no accessibility violations", async ({
  page,
}) => {
  await ensureCampaignPath(page);

  const scan = async (label: string) => {
    // Wait for a non-empty `<title>` before axe runs, or `document-title`
    // fires on a page that has one. CI run 33113909995 failed here and was
    // green on retry; `/dashboard/dnd5e/campaign` declares `generateMetadata`, so
    // the title is not missing, it is briefly out of the tree. Unlike the
    // `PAGES` loop above, both scans below run after a Server Action has
    // re-rendered the page rather than after a navigation, so
    // `networkidle` — already awaited — does not bound that window.
    await expect(page).toHaveTitle(/\S/);

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const summary = results.violations.map(
      (violation) => `${violation.id} (${violation.nodes.length} nodes)`
    );
    expect(summary, `axe violations on ${label}`).toEqual([]);
  };

  const addAdventureButton = page.getByRole("button", {
    name: messages.adventure.ladder.addButton,
  });
  await expect(addAdventureButton).toBeVisible();

  const adventureLink = page.getByRole("link", { name: "E2E Adventure" });
  if (!(await adventureLink.isVisible().catch(() => false))) {
    await addAdventureButton.click();
    const form = page.locator("form");
    await form
      .getByLabel(messages.adventure.fields.title.label)
      .fill("E2E Adventure");
    await form
      .getByRole("button", { name: messages.adventure.form.createButton })
      .click();
    await expect(adventureLink).toBeVisible();
  }

  // Campaign page: header, ladder with a row, and the add-adventure form.
  await addAdventureButton.click();
  await scan("/dashboard/dnd5e/campaign/[campaignId]");

  await adventureLink.click();
  await expect(
    page.getByRole("button", { name: messages.scene.list.addButton })
  ).toBeVisible();
  await page.waitForLoadState("networkidle");

  const sceneTitle = page.getByText("E2E Scene");
  if (!(await sceneTitle.isVisible().catch(() => false))) {
    await page
      .getByRole("button", { name: messages.scene.list.addButton })
      .click();
    const form = page.locator("form");
    await form.getByLabel(messages.scene.fields.title.label).fill("E2E Scene");
    await form
      .getByRole("button", { name: messages.scene.form.createButton })
      .click();
    await expect(sceneTitle).toBeVisible();
  }

  // Adventure page: budget panel, a scene row with its check-off control,
  // and all three add-forms open at once.
  await page
    .getByRole("button", { name: messages.scene.list.addButton })
    .click();
  await page
    .getByRole("button", { name: messages.sceneCreature.list.addButton })
    .click();
  await page
    .getByRole("button", { name: messages.loot.list.addButton })
    .click();
  await scan("/dashboard/dnd5e/adventure/[adventureId]");
});

/**
 * SPEC-014 T9: the campaign calendar, in both views. Not in `PAGES`: without
 * a campaign it renders only a "create one first" note, so the campaign is
 * made first, the same way `campaign-calendar.spec.ts` does.
 */
test("the campaign calendar has no accessibility violations", async ({
  page,
}) => {
  const campaign = await ensureCampaignPath(page);

  for (const path of [
    `${campaign}/calendar`,
    `${campaign}/calendar?view=grid`,
  ]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await expect(
      page.getByRole("heading", {
        name: messages.calendar.campaign.page.title,
      })
    ).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const summary = results.violations.map(
      (violation) => `${violation.id} (${violation.nodes.length} nodes)`
    );
    expect(summary, `axe violations on ${path}`).toEqual([]);
  }
});

// The three row/toolbar buttons this test tabs through to find, read from the
// catalogue rather than hardcoded — "Delete" here used to be a dead branch
// that never matched the actual Italian button text ("Elimina").
const FOCUSABLE_BUTTON_TEXT = new RegExp(
  [
    messages.common.table.edit,
    messages.common.form.delete,
    messages.common.filters.reset,
  ].join("|")
);

test("a keyboard user can see where the focus is", async ({ page }) => {
  // WCAG 2.4.7, which axe cannot check. It also cannot be checked by calling
  // `.focus()`: programmatic focus does not match `:focus-visible`, and the
  // computed style then reports `outline-style: none` on a perfectly fine
  // button. Only a real keypress answers the question.
  await page.goto("/dashboard/dnd5e/admin/spells");
  await page.waitForLoadState("networkidle");

  for (let step = 0; step < 80; step += 1) {
    await page.keyboard.press("Tab");

    const focused = await page.evaluate((pattern) => {
      const element = document.activeElement;

      if (!(element instanceof HTMLButtonElement)) return null;
      if (!new RegExp(pattern).test(element.innerText)) return null;

      const style = getComputedStyle(element);

      return {
        text: element.innerText.trim(),
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
      };
    }, FOCUSABLE_BUTTON_TEXT.source);

    if (focused) {
      expect(focused.outlineStyle).not.toBe("none");
      expect(parseFloat(focused.outlineWidth)).toBeGreaterThanOrEqual(2);
      return;
    }
  }

  throw new Error("Tab never reached one of the app's own buttons");
});

/**
 * SPEC-015 T8 (§8): axe at zero on the grid configuration panel. The
 * geography page as a whole is not in `PAGES` above — the Leaflet canvas
 * is its own accessibility story — so the scan is scoped to the open
 * dialog, which is exactly what the criterion names. The panel's
 * keyboard-completability has its own unit test (T5); this covers the
 * rendered dialog: labels, names, contrast.
 */
test("the map grid configuration panel has no accessibility violations", async ({
  page,
}) => {
  await page.goto("/dashboard/dnd5e/geography");
  await expect(page.locator(".leaflet-container")).toBeVisible();

  await page
    .getByRole("button", { name: messages.geography.mapOptions.trigger })
    .click();
  await page
    .getByRole("button", { name: messages.geography.gridConfig.trigger })
    .click();

  // The Dialog root itself is a zero-height `relative` wrapper (its panel
  // is `fixed`-positioned), which Playwright reports as hidden — so the
  // wait anchors on the panel's visible title instead.
  await expect(
    page.getByText(messages.geography.gridConfig.title)
  ).toBeVisible();

  // Scan a settled panel: it opens through a framer-motion fade
  // (opacity 0 → 1), and a scan that races the animation reads the text
  // against the backdrop *through* the still-translucent panel, flagging
  // every node in it — nondeterministically, depending on where the fade
  // had got to. Same lesson as the networkidle wait above.
  await page.waitForFunction(() => {
    const panel = document.querySelector('[role="dialog"] .bg-surface-raised');
    return panel !== null && getComputedStyle(panel).opacity === "1";
  });

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .include('[role="dialog"]')
    .analyze();

  const summary = results.violations.map(
    (violation) => `${violation.id} (${violation.nodes.length} nodes)`
  );

  expect(summary, "axe violations on the grid configuration panel").toEqual([]);
});

/**
 * SPEC-016 T10 (§8): axe at zero on the place popover, the same scoped-scan
 * shape the grid panel above uses and for the same reason — the geography
 * page as a whole is not in `PAGES`, so the scan covers exactly the surface
 * the criterion names.
 *
 * The zone variant is the one scanned: it renders strictly more than the
 * landmark variant (the indigo "Apri mappa" primary, "Sposta nei luoghi non
 * posizionati" and "Elimina definitivamente" on top of the title, close
 * button, entities list and attach control the two share). Creating one costs
 * a map image at creation time, so this uploads the same minimal PNG
 * `world.setup.ts` and `map-unplace.spec.ts` already rely on, and deletes the
 * place again through the popover's own "Elimina definitivamente".
 *
 * Not covered, deliberately: the landmark variant's two extra buttons
 * ("Modifica"/"Elimina" — same `<button>` classes as the zone actions beside
 * them), and a populated entities list, whose icon-only X would need an
 * attached NPC to exist here; that row's `aria-label` has its own unit test
 * in `PlaceEntityList.test.tsx`. What is scanned is the list's empty state.
 */
const A11Y_PNG_FILE = {
  name: "a11y-region.png",
  mimeType: "image/png",
  buffer: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
};

test("the place popover has no accessibility violations", async ({ page }) => {
  const title = `E2E a11y region ${Date.now()}`;

  await page.goto("/dashboard/dnd5e/geography");
  const map = page.locator(".leaflet-container");
  await expect(map).toBeVisible();
  // The image-overlay bootstrap refits the camera once after an interim
  // framing (TD-81/TD-87); right-clicking during that window positions the
  // place somewhere the later correction moves away from.
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(300);

  const navigableMarkers = page.locator(".custom-navigable-marker");
  const baselineMarkerCount = await navigableMarkers.count();

  // Inside the e2e world's 500px image, which SPEC-037's header centres
  // further right than the sidebar did (it spans x 342–842 at 1280×720).
  await chooseFromContextMenu(
    page,
    { x: 500, y: 200 },
    messages.geography.contextMenu.addPlace.trigger
  );
  // Scoped to the "Kind" field: the dashboard's `LocaleSwitcher` is a
  // `<select>` too, and the panel shows Category alongside Kind while the
  // kind is still the default "poi".
  await page
    .locator("label", { hasText: messages.geography.poiPanel.fields.kind })
    .locator("xpath=following-sibling::select[1]")
    .selectOption("region");
  await page
    .getByLabel(messages.geography.poiPanel.fields.mapImage, {
      exact: true,
    })
    .setInputFiles(A11Y_PNG_FILE);
  await page
    .getByPlaceholder(messages.geography.poiPanel.placeholders.placeName)
    .fill(title);
  await page
    .getByRole("button", { name: messages.geography.poiPanel.save.save })
    .click();

  // The panel stays open in list view after save, absolutely positioned over
  // the map's left edge — close it, or the new marker is occluded.
  await page
    .getByRole("button", {
      name: messages.geography.poiPanel.close,
      exact: true,
    })
    .click();

  // `.last()`: `fetchPlaceChildren` orders by `createdAt` ascending, so the
  // place created here is always the one rendered last.
  await expect(navigableMarkers).toHaveCount(baselineMarkerCount + 1);
  await navigableMarkers.last().click();

  const popover = page.getByRole("dialog", { name: title, exact: true });
  await expect(popover).toBeVisible();
  // Scan a settled popover: the entities list fetches on open, and a scan
  // that races it reads the "Caricamento…" placeholder instead of the
  // controls the criterion is about.
  await expect(
    popover.getByText(messages.geography.popover.entitiesEmpty)
  ).toBeVisible();

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .include('[role="dialog"]')
    .analyze();

  const summary = results.violations.map(
    (violation) => `${violation.id} (${violation.nodes.length} nodes)`
  );

  expect(summary, "axe violations on the place popover").toEqual([]);

  // Cleanup through the popover's own deletion flow (SPEC-016 T6).
  await popover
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
  await expect(popover).not.toBeVisible();
  await expect(navigableMarkers).toHaveCount(baselineMarkerCount);
});

/**
 * TD-146: the "Collega personaggio" dialog (`AttachEntityButton`), opened
 * from a landmark's popover — its two `<select>`s had no accessible label
 * and hardcoded "NPC"/"Deity" option text before this fix. Scanned in its
 * initial state (no type chosen yet), which already exercises both
 * controls the fix touched. The fixture is a landmark (`kind: "poi"`, the
 * panel's default — no map image needed, unlike the zone variant above),
 * created and deleted through its popover; the click-retry mirrors
 * `record-images.spec.ts`'s `openLandmarkPopover` — the popover refuses to
 * open until `createPoi`'s round trip gives the marker a real id.
 */
test("the attach-character dialog has no accessibility violations", async ({
  page,
}) => {
  const title = `E2E a11y attach ${Date.now()}`;

  await page.goto("/dashboard/dnd5e/geography");
  await expect(page.locator(".leaflet-container")).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(300);

  const marker = page.getByRole("button", { name: title, exact: true });
  const popover = page.getByRole("dialog", { name: title, exact: true });

  try {
    await chooseFromContextMenu(
      page,
      { x: 460, y: 320 },
      messages.geography.contextMenu.addPlace.trigger
    );
    await page
      .getByPlaceholder(messages.geography.poiPanel.placeholders.placeName)
      .fill(title);
    await page
      .getByRole("button", { name: messages.geography.poiPanel.save.save })
      .click();
    // The panel stays open over the map's left edge after save; close it or
    // the new marker may be occluded.
    await page
      .getByRole("button", {
        name: messages.geography.poiPanel.close,
        exact: true,
      })
      .click();

    await expect(async () => {
      await marker.click();
      await expect(popover).toBeVisible({ timeout: 500 });
    }).toPass({ timeout: 10_000 });

    await popover
      .getByRole("button", { name: messages.geography.popover.attach })
      .click();
    // Same lesson as the grid configuration panel above: `Modal`'s
    // `Dialog` root is a zero-height `relative` wrapper (its panel is
    // `fixed`-positioned), which Playwright reports as hidden even when
    // open — so the wait anchors on a control inside it instead. This is
    // also the accessible-name assertion the fix is about: the type
    // select is only reachable this way once it has a real label.
    const typeSelect = page.getByLabel(
      messages.geography.attachEntity.typeLabel
    );
    await expect(typeSelect).toBeVisible();

    // Scan a settled dialog, as the grid configuration panel above does:
    // `Modal`'s panel fades in through framer-motion, and a scan that races
    // the fade measures text through a still-translucent panel — the
    // "Annulla" button read 4.43:1 that way on a CI run (PR #445), well
    // under what the same colours give on the opaque panel.
    await typeSelect.evaluate(
      (select) =>
        new Promise<void>((resolve) => {
          const settled = () => {
            for (let el: Element | null = select; el; el = el.parentElement) {
              if (getComputedStyle(el).opacity !== "1") return false;
            }
            return true;
          };
          const poll = () =>
            settled() ? resolve() : requestAnimationFrame(poll);
          poll();
        })
    );

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .include('[role="dialog"]')
      .analyze();

    expect(
      results.violations.map(
        (violation) => `${violation.id} (${violation.nodes.length} nodes)`
      ),
      "axe violations on the attach-character dialog"
    ).toEqual([]);

    // Headless UI's `Dialog` closes the attach modal on Escape, returning
    // to the popover underneath.
    await page.keyboard.press("Escape");
    await expect(typeSelect).not.toBeVisible();
  } finally {
    // Idempotent, same shape as `deleteLandmarkIfPresent` in
    // `record-images.spec.ts`: re-navigate and re-open the popover if the
    // steps above didn't get that far (e.g. the axe assertion threw).
    await page.goto("/dashboard/dnd5e/geography");
    await expect(page.locator(".leaflet-container")).toBeVisible();
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(300);
    if ((await marker.count()) > 0) {
      if (!(await popover.isVisible())) {
        await expect(async () => {
          await marker.click();
          await expect(popover).toBeVisible({ timeout: 500 });
        }).toPass({ timeout: 10_000 });
      }
      await popover
        .getByRole("button", {
          name: messages.geography.popover.remove,
          exact: true,
        })
        .click();
      // SPEC-023: a landmark's own one question — pick the
      // destructive outcome, then confirm it.
      await page
        .getByRole("radio", {
          name: messages.geography.removeLandmark.outcomes.deleteLabel,
        })
        .click();
      await page
        .getByRole("button", {
          name: messages.geography.removeLandmark.confirm,
        })
        .click();
      await expect(marker).toHaveCount(0);
    }
  }
});

/**
 * SPEC-020 T6: images on records. `PAGES` already reaches the image field
 * (`/admin/npc/new`) and the lists, but only in their empty states — the
 * field before any upload, and rows whose thumbnails are the `aria-hidden`
 * placeholder, since nothing in the seed carries an image. This scans them
 * with a real image in place: the field with its preview and its replace /
 * remove buttons, and the admin table and public card list with a loaded
 * thumbnail. The popover's entity list with a portrait is scanned in
 * `record-images.spec.ts`, which already builds the landmark it needs. The
 * NPC is deleted in `finally`.
 */
test("the image field and list thumbnails have no accessibility violations", async ({
  page,
}) => {
  const name = `E2E a11y ritratto ${Date.now()}`;
  const scan = async (label: string) => {
    await page.waitForLoadState("networkidle");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const summary = results.violations.map(
      (violation) => `${violation.id} (${violation.nodes.length} nodes)`
    );
    expect(summary, `axe violations on ${label}`).toEqual([]);
  };
  const adminRow = page.getByRole("row").filter({ hasText: name });

  try {
    await page.goto("/dashboard/dnd5e/admin/npc/new");
    await expect(
      page.getByRole("heading", { name: messages.npc.form.createTitle })
    ).toBeVisible();
    await page.getByLabel(messages.common.fields.name.label).fill(name);
    await page
      .getByLabel(messages.common.fields.image.label, { exact: true })
      .setInputFiles(await portraitPng());
    await expect(
      page.getByRole("img", { name: messages.common.fields.image.previewAlt })
    ).toBeVisible();
    await scan("the image field with a preview");

    await page
      .getByRole("button", { name: messages.npc.form.createButton })
      .click();
    await page.waitForURL("**/dashboard/dnd5e/admin/npc");

    await page.goto(
      `/dashboard/dnd5e/admin/npc?query=${encodeURIComponent(name)}`
    );
    await expect(adminRow.getByRole("img", { name })).toBeVisible();
    await scan("the admin list with a thumbnail");

    await page.goto(`/dashboard/dnd5e/npc?query=${encodeURIComponent(name)}`);
    await expect(page.getByRole("img", { name }).first()).toBeVisible();
    await scan("the public card list with a thumbnail");
  } finally {
    await page.goto(
      `/dashboard/dnd5e/admin/npc?query=${encodeURIComponent(name)}`
    );
    await page.waitForLoadState("networkidle");
    if ((await adminRow.count()) > 0) {
      await chooseRowAction(page, adminRow, ROW_ACTION.delete);
      await page
        .getByRole("dialog")
        .getByRole("button", { name: messages.common.form.delete })
        .click();
      await expect(adminRow).toHaveCount(0);
    }
  }
});

/**
 * SPEC-021 T8: what the Daggerheart lists above cannot show empty — a card
 * view (the card list's grid, and the domain's page), and a class page with
 * a subclass and a card. The fixture is built through the admin UI and
 * removed in `finally`, in reverse order; invented content only.
 */
test("the Daggerheart card view and class page have no accessibility violations", async ({
  page,
}) => {
  test.setTimeout(DAGGERHEART_FIXTURE_TIMEOUT);
  const names = daggerheartFixtureNames(Date.now());
  const scan = async (label: string) => {
    await page.waitForLoadState("networkidle");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const summary = results.violations.map(
      (violation) => `${violation.id} (${violation.nodes.length} nodes)`
    );
    expect(summary, `axe violations on ${label}`).toEqual([]);
  };

  try {
    await createDaggerheartFixture(page, names);

    await page.goto(
      `/dashboard/daggerheart/domain-cards?query=${encodeURIComponent(names.card)}&view=cards`
    );
    await expect(page.getByRole("article", { name: names.card })).toBeVisible();
    await scan("the domain card list as card views");

    await page.goto(
      `/dashboard/daggerheart/domains?query=${encodeURIComponent(names.domainA)}`
    );
    await page.getByRole("link", { name: names.domainA, exact: true }).click();
    await expect(page.getByRole("article", { name: names.card })).toBeVisible();
    await scan("a domain's page with its card");

    await page.goto(
      `/dashboard/daggerheart/classes?query=${encodeURIComponent(names.className)}`
    );
    await scan("the class list with a class");
    await page
      .getByRole("link", { name: names.className, exact: true })
      .click();
    await expect(
      page.getByRole("region", { name: names.subclass })
    ).toBeVisible();
    await scan("a class page with a subclass and a card");
  } finally {
    await deleteDaggerheartFixture(page, names);
  }
});

/**
 * SPEC-040 T4 (§8): axe at zero on the open quick-reference panel — a modal
 * dialog named by its heading, opened here with `p` as a DM would. What it
 * lists depends on the account's pins, so this scans whatever is there, the
 * empty state included.
 */
test("the quick-reference panel has no accessibility violations", async ({
  page,
}) => {
  await page.goto("/dashboard/dnd5e");
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("p");
  const heading = page
    .getByRole("dialog")
    .getByRole("heading", { name: messages.quickReference.panel.title });
  await expect(heading).toBeFocused();

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const summary = results.violations.map(
    (violation) => `${violation.id} (${violation.nodes.length} nodes)`
  );
  expect(summary, "axe violations on the quick-reference panel").toEqual([]);
});
