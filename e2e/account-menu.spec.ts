import { expect, test, type Page } from "@playwright/test";

/**
 * SPEC-044 T16: the header's account menu is a native popover. Escape, the
 * click outside and focus going back to its button come from the browser,
 * which jsdom and Storybook's synthetic keyboard cannot exercise.
 */
const accountButton = (page: Page) =>
  page.getByRole("button", { name: "Account, lingua, crediti ed esci" });

const creditsLink = (page: Page) => page.getByRole("link", { name: "Crediti" });

test.describe("account menu", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/dashboard/dnd5e/spells");
  });

  test("opens, closes on Escape and gives focus back", async ({ page }) => {
    const button = accountButton(page);
    await button.click();
    await expect(creditsLink(page)).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(creditsLink(page)).toBeHidden();
    await expect(button).toBeFocused();
  });

  test("closes on a click outside it", async ({ page }) => {
    await accountButton(page).click();
    await expect(creditsLink(page)).toBeVisible();
    await page.mouse.click(640, 700);
    await expect(creditsLink(page)).toBeHidden();
  });

  test("closes once one of its links is followed", async ({ page }) => {
    await accountButton(page).click();
    await creditsLink(page).click();
    await expect(page).toHaveURL(/\/dashboard\/dnd5e\/credits$/);
    await expect(creditsLink(page)).toBeHidden();
  });
});
