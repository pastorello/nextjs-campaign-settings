import type { Locator, Page } from "@playwright/test";

const exactly = (text: string) =>
  new RegExp(`^\\s*${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`);

type OptionChoice = { index: number } | { name: string };

/**
 * Picks an entry of the form `Select` labelled `label` inside `scope`.
 * A single choice is a native `<select>` (SPEC-044 T12b), picked with
 * `selectOption`; a multiple or grouped one is still the Headless UI listbox
 * (SPEC-038 T2), opened beside its button. `{ name }` matches a native option's
 * text exactly (a listbox option's as a substring); `{ index }` counts the visible options from 0.
 */
export async function chooseStyledOption(
  scope: Locator | Page,
  label: string,
  option: OptionChoice
) {
  const control = scope.getByLabel(label, { exact: true });
  const isNative = await control.evaluate(
    (element) => element instanceof HTMLSelectElement
  );
  if (isNative) {
    const options = control.locator("option:not([hidden])");
    const entry =
      "index" in option
        ? options.nth(option.index)
        : options.filter({ hasText: exactly(option.name) }).first();
    const value = await entry.getAttribute("value");
    await control.selectOption(value ?? "");
    return;
  }
  await control.click();
  const options = scope.getByRole("option");
  await (
    "index" in option
      ? options.nth(option.index)
      : options.filter({ hasText: option.name }).first()
  ).click();
}

/** The text of the option the native select labelled `label` shows. */
export const selectedText = (scope: Locator | Page, label: string) =>
  scope
    .getByLabel(label, { exact: true })
    .evaluate(
      (select: HTMLSelectElement) =>
        select.selectedOptions[0]?.textContent?.trim() ?? ""
    );
