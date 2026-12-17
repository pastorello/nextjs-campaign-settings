import { test, expect, type Page } from "@playwright/test";

import messages from "@/messages/it.json";

import { ensureCampaignPath } from "./helpers/ensureCampaign";
import { createSpell, deleteSpell, gotoSpellList } from "./helpers/spells";

/**
 * SPEC-040 T4: the quick-reference panel — opened with `p` or the header
 * button, listing the DM's pins in their order, each a list row with its
 * own controls — and what it must leave alone (a field's text, a form's
 * unsaved input).
 *
 * The spells are created here, pinned from their list, and removed at the
 * end, so the test never moves a pin another run or a person relies on.
 */

const copy = messages.quickReference.panel;
// The dialog's root is a zero-height wrapper around a `fixed` panel, which
// Playwright reports as hidden even when open (see `a11y.spec.ts`), so the
// tests read the panel inside it, under the dialog named by its heading.
const panelOf = (page: Page) =>
  page
    .getByRole("dialog", { name: copy.title, exact: true })
    .getByTestId("quick-reference-panel");

/** A pinned row in the panel, found through its name. */
const rowOf = (page: Page, name: string) =>
  panelOf(page)
    .getByTestId("library-row")
    .filter({ has: page.getByRole("heading", { name, exact: true }) });

/** How many pins the header button's badge counts. */
async function pinCount(page: Page) {
  const label =
    (await page
      .getByTestId("quick-reference-button")
      .getAttribute("aria-label")) ?? "";
  return Number(/\d+/.exec(label)?.[0] ?? 0);
}

/** Pins every spell the list filtered to `query` shows, in the list's order. */
async function pinFromList(page: Page, query: string, names: string[]) {
  await gotoSpellList(page, query);
  for (const name of names) {
    const before = await pinCount(page);
    const toggle = page
      .getByTestId("library-row")
      .filter({ has: page.getByRole("heading", { name, exact: true }) })
      .getByTestId("pin-toggle");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    // The icon changes at once; the badge only once the server has saved
    // the pin and the layout re-rendered.
    await expect.poll(() => pinCount(page)).toBe(before + 1);
  }
}

/** The names of `names` in the order the panel lists them. */
async function panelOrder(page: Page, names: string[]) {
  const headings = await panelOf(page)
    .getByTestId("library-row")
    .getByRole("heading", { level: 3 })
    .allInnerTexts();
  return headings.filter((heading) => names.includes(heading.trim()));
}

/** Presses `p` on the page itself, outside any field. */
async function pressP(page: Page) {
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  });
  await page.keyboard.press("p");
}

test("the panel opens with p, lists the pins in order, moves and unpins them", async ({
  page,
}) => {
  test.slow();
  const stamp = Date.now();
  const first = `E2E Rapido A ${stamp}`;
  const second = `E2E Rapido B ${stamp}`;
  await createSpell(page, first);
  await createSpell(page, second);

  try {
    await pinFromList(page, `E2E Rapido`, [first, second]);

    // `p` anywhere on the page opens it, with focus on its heading.
    await page.goto("/dashboard/dnd5e");
    await page.waitForLoadState("networkidle");
    await pressP(page);
    const panel = panelOf(page);
    await expect(panel).toBeVisible();
    await expect(
      panel.getByRole("heading", { name: copy.title, exact: true })
    ).toBeFocused();
    // A new pin goes to the bottom (§5.2.2).
    await expect
      .poll(() => panelOrder(page, [first, second]))
      .toEqual([first, second]);

    // Each row carries its domain's label, and expands to its card.
    await expect(rowOf(page, first).getByTestId("pinned-domain")).toHaveText(
      messages.spells.page.itemSingular
    );
    await rowOf(page, first)
      .getByRole("heading", { name: first, exact: true })
      .click();
    await expect(
      rowOf(page, first).getByRole("button", { expanded: true }).first()
    ).toBeVisible();

    // `p` again closes it.
    await page.keyboard.press("p");
    await expect(panel).toBeHidden();

    // Move the second up: the order is saved, and there after a reload.
    await page.getByTestId("quick-reference-button").click();
    await expect(panel).toBeVisible();
    await panel
      .getByRole("button", {
        name: copy.moveUp.replace("{name}", second),
      })
      .click();
    await page.waitForLoadState("networkidle");
    await page.reload();
    await page.waitForLoadState("networkidle");
    await page.getByTestId("quick-reference-button").click();
    await expect(panel).toBeVisible();
    await expect
      .poll(() => panelOrder(page, [first, second]))
      .toEqual([second, first]);

    // Escape closes it, and focus returns to the button that opened it.
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(page.getByTestId("quick-reference-button")).toBeFocused();

    // The other system has its own list (§5.4).
    await page.goto("/dashboard/daggerheart");
    await page.waitForLoadState("networkidle");
    await pressP(page);
    await expect(panel).toBeVisible();
    await expect(rowOf(page, first)).toHaveCount(0);
    await page.keyboard.press("Escape");

    // "Apri nell'elenco" opens the record's list and closes the panel.
    await page.goto("/dashboard/dnd5e");
    await page.waitForLoadState("networkidle");
    await pressP(page);
    await rowOf(page, first)
      .getByRole("link", {
        name: copy.openInListLabel.replace("{name}", first),
      })
      .click();
    await page.waitForURL(/\/dashboard\/dnd5e\/spells\?query=/);
    await expect(panel).toBeHidden();
    await expect(
      page.getByRole("heading", { name: first, exact: true })
    ).toBeVisible();

    // Unpinning from the panel takes the row out of it.
    await page.waitForLoadState("networkidle");
    await pressP(page);
    for (const name of [first, second]) {
      await rowOf(page, name)
        .getByRole("button", { name: messages.quickReference.toggle.unpin })
        .click();
      await expect(rowOf(page, name)).toHaveCount(0);
    }
  } finally {
    await deleteSpell(page, first);
    await deleteSpell(page, second);
  }
});

test("p types in a field, and opening the panel keeps a form's unsaved input", async ({
  page,
}) => {
  await ensureCampaignPath(page);
  await page.waitForLoadState("networkidle");
  await page
    .getByRole("button", { name: messages.adventure.ladder.addButton })
    .click();
  const title = page
    .locator("form")
    .getByLabel(messages.adventure.fields.title.label);

  // Inside the field, `p` is a letter (§5.3, edge cases).
  await title.fill("Bozza ");
  await title.press("p");
  await expect(title).toHaveValue("Bozza p");
  await expect(panelOf(page)).toHaveCount(0);

  // Outside it, `p` opens the panel; closing it leaves the input as it was.
  await pressP(page);
  await expect(panelOf(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panelOf(page)).toBeHidden();
  await expect(title).toHaveValue("Bozza p");
});
