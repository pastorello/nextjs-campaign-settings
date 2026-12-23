import AxeBuilder from "@axe-core/playwright";
import { test, expect, type Page } from "@playwright/test";

import messages from "@/messages/it.json";

import { fillTemplate } from "./helpers/accounts";
import { createCampaignInDialog } from "./helpers/ensureCampaign";

const t = messages.common.preview;
const LIST = "/dashboard/dnd5e/campaign";
const OVERVIEW = /\/dashboard\/dnd5e$/;

const bar = (page: Page) =>
  page.getByRole("complementary", { name: t.barLabel });
const exitButton = (page: Page) => page.getByRole("button", { name: t.exit });
const startButton = (page: Page) => page.getByRole("button", { name: t.start });

/** Creates a campaign and leaves its page open. Returns the page's path. */
async function createCampaign(page: Page, title: string): Promise<string> {
  await page.goto(LIST);
  // A click that lands before hydration is swallowed.
  await page.waitForLoadState("networkidle");
  await createCampaignInDialog(page, title);
  await page.waitForURL(/\/dashboard\/dnd5e\/campaign\/\d+$/);
  await page.waitForLoadState("networkidle");
  return new URL(page.url()).pathname;
}

async function startPreview(page: Page) {
  await startButton(page).click();
  await page.waitForURL(OVERVIEW);
  await expect(bar(page)).toBeVisible();
}

/**
 * SPEC-045 T2: the DM starts the preview from a campaign's page, sees the bar
 * on every page, and leaves it. What each page shows is T3's to compare with
 * a real player's.
 */
test("the DM sees the app as a campaign's players do, and comes back", async ({
  page,
}) => {
  test.slow();
  const title = `E2E Anteprima ${Date.now()}`;
  const campaignPath = await createCampaign(page, title);

  await startPreview(page);
  await expect(bar(page)).toContainText(
    fillTemplate(t.viewing, { campaign: title })
  );
  // The player's header: no management section, no quick-reference panel.
  await expect(
    page.getByRole("link", { name: messages.common.nav.sections.manage })
  ).toHaveCount(0);
  await expect(page.getByTestId("quick-reference-button")).toHaveCount(0);

  // "Back" asks for the campaign's page again, which a player cannot open:
  // not the copy the browser kept from before the preview.
  await page.goBack();
  await expect(
    page.getByRole("heading", { name: messages.common.forbidden.title })
  ).toBeVisible();
  await expect(page.getByText(title)).toHaveCount(0);

  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["", "/npc", "/spells", "/geography", "/search"]) {
      await page.goto(`/dashboard/dnd5e${path}`);
      await expect(bar(page)).toBeVisible();
      await expect(exitButton(page)).toBeInViewport();
    }
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  }
  await page.setViewportSize({ width: 1280, height: 800 });

  // By keyboard: the exit is the first thing Tab reaches on a fresh page.
  await page.goto("/dashboard/dnd5e/npc");
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("Tab");
  await expect(exitButton(page)).toBeFocused();
  await page.keyboard.press("Enter");

  await page.waitForURL(`**${campaignPath}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect(startButton(page)).toBeVisible();
  await expect(bar(page)).toHaveCount(0);

  // "Back" is the DM's own view of that page.
  await page.goBack();
  await expect(page).toHaveURL(/\/dashboard\/dnd5e\/npc$/);
  await expect(
    page.getByRole("link", { name: messages.common.nav.sections.manage })
  ).toBeVisible();
  await expect(bar(page)).toHaveCount(0);
});

test("a DM-only page is the players' 403 in the preview, and opens after leaving it", async ({
  page,
}) => {
  await createCampaign(page, `E2E Anteprima 403 ${Date.now()}`);
  await startPreview(page);

  const response = await page.goto("/dashboard/dnd5e/admin/npc");
  expect(response?.status()).toBe(403);
  await expect(
    page.getByRole("heading", { name: messages.common.forbidden.title })
  ).toBeVisible();
  await page.waitForLoadState("networkidle");
  await exitButton(page).click();

  await expect(
    page.getByRole("link", { name: messages.common.nav.sections.manage })
  ).toBeVisible();
  await expect(page).toHaveURL(/\/dashboard\/dnd5e\/admin\/npc$/);
  await expect(page.getByRole("table")).toBeVisible();
  await expect(exitButton(page)).toHaveCount(0);
});

test("a page opened before the preview still saves, and archiving ends the preview", async ({
  page,
  context,
}) => {
  const campaignPath = await createCampaign(
    page,
    `E2E Anteprima archiviata ${Date.now()}`
  );
  const other = await context.newPage();
  await other.goto(campaignPath);
  await other.waitForLoadState("networkidle");
  await startPreview(page);

  await other
    .getByRole("button", { name: messages.campaign.archive.archive })
    .click();
  await expect(
    other.getByText(messages.campaign.archive.archived)
  ).toBeVisible();

  await page.goto(campaignPath);
  await expect(page.getByTestId("archived-banner")).toBeVisible();
  await expect(bar(page)).toHaveCount(0);
  // Its players cannot read it, so there is nothing to preview.
  await expect(startButton(page)).toHaveCount(0);
});

test("signing out ends the preview", async ({ page, context }) => {
  await createCampaign(page, `E2E Anteprima uscita ${Date.now()}`);
  await startPreview(page);
  const previewCookies = async () =>
    (await context.cookies()).filter(({ name }) => name === "campaign-preview");
  expect(await previewCookies()).toHaveLength(1);

  await page
    .getByRole("button", { name: messages.common.nav.accountMenu })
    .click();
  await page
    .getByRole("button", { name: messages.common.nav.signOut, exact: true })
    .click();

  await expect(page).not.toHaveURL(/dashboard/);
  expect(await previewCookies()).toHaveLength(0);
});
