import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import HeaderSelect from "./HeaderSelect";

// Headless UI's listbox measures itself with ResizeObserver, which jsdom
// does not implement.
global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const options = [
  { value: "it", label: "Italiano" },
  { value: "en", label: "English" },
];

describe("HeaderSelect", () => {
  it("is a native select on a phone", () => {
    const onChange = vi.fn();
    render(
      <HeaderSelect
        label="Lingua"
        value="it"
        options={options}
        onChange={onChange}
        tone="panel"
        isNative
      />
    );

    fireEvent.change(screen.getByRole("combobox", { name: "Lingua" }), {
      target: { value: "en" },
    });
    expect(onChange).toHaveBeenCalledWith("en");
  });

  it("is a styled listbox on a desktop, named by its label and value", async () => {
    const onChange = vi.fn();
    render(
      <HeaderSelect
        label="Lingua"
        value="it"
        options={options}
        onChange={onChange}
        tone="band"
        isNative={false}
      />
    );

    expect(screen.queryByRole("combobox")).toBeNull();
    const button = screen.getByRole("button", { name: /Lingua/ });
    expect(button).toHaveTextContent("Italiano");
    fireEvent.click(button);
    fireEvent.click(await screen.findByRole("option", { name: "English" }));
    expect(onChange).toHaveBeenCalledWith("en");
  });
});
