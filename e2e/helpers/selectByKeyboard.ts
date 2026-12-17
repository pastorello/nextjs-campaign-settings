import { expect, type Page } from "@playwright/test";

import messages from "@/messages/it.json";

/**
 * Selects `expected` with the keyboard — `anchorKey` (Home/End) to one end of
 * the line, then `count` presses of `extendKey` (Shift+Arrow) — and retries
 * until the editor's own state holds it. The link button is enabled only
 * then, so it is the barrier.
 *
 * Why the retry: ProseMirror learns of a caret move from the asynchronous
 * `selectionchange`, and the view update for the last typed character can
 * land after the Home/End and write the old caret back into the DOM. Against
 * a production build (CI since ADR-0025) keystrokes and that update are close
 * enough that it happened on every attempt — the bold then toggled on an
 * empty caret. Pressing the anchor key again collapses whatever is selected,
 * so every attempt starts from the same place.
 */
export const selectByKeyboard = async (
  page: Page,
  anchorKey: "Home" | "End",
  extendKey: "Shift+ArrowRight" | "Shift+ArrowLeft",
  count: number,
  expected: string
) => {
  const linkButton = page.getByRole("button", {
    name: messages.common.richText.link,
  });
  await expect(async () => {
    await page.keyboard.press(anchorKey);
    for (let i = 0; i < count; i += 1) {
      await page.keyboard.press(extendKey);
    }
    expect(
      await page.evaluate(() => window.getSelection()?.toString() ?? "")
    ).toBe(expected);
    await expect(linkButton).toHaveAttribute("aria-disabled", "false", {
      timeout: 1_000,
    });
  }).toPass({ timeout: 15_000 });
};
