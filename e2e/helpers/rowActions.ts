import type { Locator, Page } from "@playwright/test";

import messages from "@/messages/it.json";

const t = messages.common.table;

/** The entries of an admin row's "⋯" menu (SPEC-037 §5.6). */
export const ROW_ACTION = {
  place: t.placeOnMap,
  export: t.exportMarkdown,
  delete: t.deleteEllipsis,
} as const;

/**
 * A row's "⋯" button. Its accessible name carries the item's own name
 * ("Altre azioni per {name}", TD-136); within one row the prefix is enough.
 */
export const rowMenuButton = (row: Locator) =>
  row.getByRole("button", { name: t.moreActions.replace("{name}", "").trim() });

/**
 * Opens a row's menu and picks one of its entries. The menu is anchored in
 * a portal, so its items are found on the page, not inside the row.
 */
export async function chooseRowAction(page: Page, row: Locator, item: string) {
  await rowMenuButton(row).click();
  await page.getByRole("menuitem", { name: item }).click();
}

/** The row menu's export entry, a download link (SPEC-033 T1). */
export async function rowExportItem(page: Page, row: Locator) {
  await rowMenuButton(row).click();
  return page.getByRole("menuitem", { name: ROW_ACTION.export });
}
