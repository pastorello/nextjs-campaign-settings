import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import Select from ".";

// Headless UI's listbox measures itself with ResizeObserver, which jsdom
// does not implement.
global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

describe("Select", () => {
  it("display void options", () => {
    render(<Select value={0} onChange={vi.fn()} options={[]} />);

    const selectElement = screen.getByTestId("form-select");
    expect(selectElement).toBeInTheDocument();

    fireEvent.click(selectElement);
    expect(screen.queryByText("asd")).not.toBeInTheDocument();
  });

  it("display 1 option", () => {
    render(
      <Select
        value={0}
        onChange={vi.fn()}
        options={[{ value: 0, label: "asd" }]}
      />
    );

    const selectElement = screen.getByTestId("form-select");
    expect(selectElement).toBeInTheDocument();

    fireEvent.click(selectElement);

    const listbox = screen.getByText("asd");
    expect(listbox).toBeInTheDocument();
  });
});

const SPELL_SCHOOLS = [
  { value: "evocation", label: "Evocation" },
  { value: "abjuration", label: "Abjuration" },
];

// SPEC-044 T4: what Select does today, pinned before T12's native select
// replaces it for single choice. D7 is the defect T12 fixes.
describe("Select — characterisation (SPEC-044 T4)", () => {
  it("D7: shows the first option given, as if chosen, when nothing is", () => {
    render(<Select value="" onChange={vi.fn()} options={SPELL_SCHOOLS} />);
    expect(screen.getByRole("button")).toHaveTextContent("Evocation");
  });

  it("shows the placeholder when nothing is chosen in a multiple select", () => {
    render(
      <Select value={[]} multiple onChange={vi.fn()} options={SPELL_SCHOOLS} />
    );
    expect(screen.getByRole("button")).toHaveTextContent("placeholder");
  });

  it("shows the first chosen label and how many more in a multiple select", () => {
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

  it("sorts options by label unless keepOrder is set", () => {
    const { unmount } = render(
      <Select value="" onChange={vi.fn()} options={SPELL_SCHOOLS} />
    );
    fireEvent.click(screen.getByRole("button"));
    expect(
      screen.getAllByRole("option").map((option) => option.textContent)
    ).toEqual(["Abjuration", "Evocation"]);
    unmount();

    render(
      <Select value="" keepOrder onChange={vi.fn()} options={SPELL_SCHOOLS} />
    );
    fireEvent.click(screen.getByRole("button"));
    expect(
      screen.getAllByRole("option").map((option) => option.textContent)
    ).toEqual(["Evocation", "Abjuration"]);
  });

  it("calls onChange with the chosen option's value", () => {
    const onChange = vi.fn();
    render(<Select value="" onChange={onChange} options={SPELL_SCHOOLS} />);
    fireEvent.click(screen.getByRole("button"));
    fireEvent.click(screen.getByRole("option", { name: "Evocation" }));
    expect(onChange).toHaveBeenCalledWith("evocation");
  });

  it("names the button from a hidden label", () => {
    render(
      <Select
        value="evocation"
        ariaLabel="School"
        onChange={vi.fn()}
        options={SPELL_SCHOOLS}
      />
    );
    expect(screen.getByRole("button")).toHaveAccessibleName(/^School/);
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
