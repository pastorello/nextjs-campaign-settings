import type { Locator } from "@playwright/test";

/**
 * Picks an entry of the styled `Select` (SPEC-038 T2), the Headless UI
 * listbox that replaced the calendar's native selects: `selectOption` only
 * works on a `<select>`. `label` is the control's visible label; the list
 * opens inside `scope`, beside its button.
 */
export async function chooseStyledOption(
  scope: Locator,
  label: string,
  option: { index: number } | { name: string }
) {
  await scope.getByLabel(label, { exact: true }).click();
  const options = scope.getByRole("option");
  await (
    "index" in option
      ? options.nth(option.index)
      : options.filter({ hasText: option.name }).first()
  ).click();
}
