import { fireEvent, within } from "@testing-library/react";

/** Picks the option whose text is `text` in a native `<select>`, as a user would. */
export default function chooseOption(select: HTMLElement, text: string) {
  const option = within(select)
    .getAllByRole("option", { hidden: true })
    .find((item) => item.textContent === text);
  if (!option) throw new Error(`No option "${text}" in the select`);
  fireEvent.change(select, {
    target: { value: option.getAttribute("value") },
  });
}
