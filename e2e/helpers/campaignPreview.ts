import { expect, type Page } from "@playwright/test";

import messages from "@/messages/it.json";

const t = messages.common.preview;

/** The bar on every page of the DM's preview (SPEC-045 §5). */
export const previewBar = (page: Page) =>
  page.getByRole("complementary", { name: t.barLabel });

export const startPreviewButton = (page: Page) =>
  page.getByRole("button", { name: t.start });

/** Starts the preview from a campaign's page, already open and hydrated. */
export async function startPreview(page: Page) {
  await startPreviewButton(page).click();
  await page.waitForURL(/\/dashboard\/dnd5e$/);
  await expect(previewBar(page)).toBeVisible();
}
