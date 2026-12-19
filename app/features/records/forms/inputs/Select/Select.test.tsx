import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import Select from ".";

// Headless UI's listbox measures itself with ResizeObserver, which jsdom
// does not implement.
global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const SPELL_SCHOOLS = [
  { value: "evocation", label: "Evocation" },
  { value: "abjuration", label: "Abjuration" },
];

const optionLabels = () =>
  within(screen.getByRole("combobox"))
    .getAllByRole("option")
    .filter((option) => !option.hidden)
    .map((option) => option.textContent);

describe("Select — single choice (native)", () => {
  it("D7: shows the placeholder, not the first option, when nothing is chosen", () => {
    render(
      <Select
        value=""
        label="School"
        onChange={vi.fn()}
        options={SPELL_SCHOOLS}
      />
    );

    const select = screen.getByRole("combobox", { name: "School" });
    expect(select).toHaveValue("");
    expect(
      within(select).getByRole("option", { hidden: true, selected: true })
    ).toHaveTextContent("placeholder");
  });

  it("shows the chosen option", () => {
    render(
      <Select value="abjuration" onChange={vi.fn()} options={SPELL_SCHOOLS} />
    );
    expect(screen.getByRole("combobox")).toHaveValue("abjuration");
  });

  it("sorts options by label unless shouldKeepOrder is set", () => {
    const { unmount } = render(
      <Select value="" onChange={vi.fn()} options={SPELL_SCHOOLS} />
    );
    expect(optionLabels()).toEqual(["Abjuration", "Evocation"]);
    unmount();

    render(
      <Select
        value=""
        shouldKeepOrder
        onChange={vi.fn()}
        options={SPELL_SCHOOLS}
      />
    );
    expect(optionLabels()).toEqual(["Evocation", "Abjuration"]);
  });

  it("calls onChange with the chosen option's own value, numbers included", () => {
    const onChange = vi.fn();
    render(
      <Select
        value={0}
        onChange={onChange}
        options={[
          { value: 1, label: "One" },
          { value: 2, label: "Two" },
        ]}
      />
    );
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "2" } });
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it("is named by a hidden label when no visible one is drawn", () => {
    render(
      <Select
        value="evocation"
        ariaLabel="School"
        onChange={vi.fn()}
        options={SPELL_SCHOOLS}
      />
    );
    expect(screen.getByRole("combobox")).toHaveAccessibleName("School");
  });

  it("D8: carries its own error", () => {
    render(
      <Select
        value=""
        label="School"
        error="Scegli una scuola."
        onChange={vi.fn()}
        options={SPELL_SCHOOLS}
      />
    );
    const select = screen.getByRole("combobox", { name: "School" });
    expect(select).toHaveAttribute("aria-invalid", "true");
    expect(select).toHaveAccessibleDescription("Scegli una scuola.");
  });

  it("submits under the name it is given", () => {
    render(
      <Select
        value=""
        name="school"
        onChange={vi.fn()}
        options={SPELL_SCHOOLS}
      />
    );
    expect(screen.getByRole("combobox")).toHaveAttribute("name", "school");
  });
});

describe("Select — multiple choice and groups (listbox)", () => {
  it("shows the placeholder when nothing is chosen", () => {
    render(
      <Select value={[]} multiple onChange={vi.fn()} options={SPELL_SCHOOLS} />
    );
    expect(screen.getByRole("button")).toHaveTextContent("placeholder");
  });

  it("shows the first chosen label and how many more", () => {
    render(
      <Select
        value={["evocation", "abjuration"]}
        multiple
        onChange={vi.fn()}
        options={SPELL_SCHOOLS}
      />
    );
    expect(screen.getByRole("button")).toHaveTextContent("Evocation +1");
  });

  it("D7: a grouped select shows the placeholder when nothing is chosen", () => {
    render(
      <Select
        value=""
        onChange={vi.fn()}
        groups={[{ label: "Arcane", options: SPELL_SCHOOLS }]}
      />
    );
    expect(screen.getByRole("button")).toHaveTextContent("placeholder");
  });

  it("puts grouped options under a named group", () => {
    render(
      <Select
        value=""
        onChange={vi.fn()}
        groups={[{ label: "Arcane", options: SPELL_SCHOOLS }]}
      />
    );
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("group", { name: "Arcane" })).toBeInTheDocument();
  });
});
