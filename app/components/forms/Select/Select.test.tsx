import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { Select } from ".";

const OPTIONS = [
  { value: 1, label: "Primo" },
  { value: 2, label: "Secondo" },
];

describe("Select", () => {
  it("shows the placeholder when the value matches no option", () => {
    render(
      <Select
        aria-label="Mese"
        options={OPTIONS}
        value={null}
        placeholder="Scegli"
      />
    );
    const select = screen.getByRole("combobox", { name: "Mese" });
    expect(select).toHaveValue("");
    expect(select).toHaveDisplayValue("Scegli");
  });

  it("shows the option matching the value", () => {
    render(<Select aria-label="Mese" options={OPTIONS} value={2} />);
    expect(screen.getByRole("combobox")).toHaveDisplayValue("Secondo");
  });

  it("passes the option's own typed value to onChange", () => {
    const onChange = vi.fn();
    render(
      <Select
        aria-label="Mese"
        options={OPTIONS}
        value={1}
        onChange={onChange}
      />
    );
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "2" } });
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it("offers no placeholder once something is chosen", () => {
    render(
      <Select
        aria-label="Mese"
        options={OPTIONS}
        value={1}
        placeholder="Scegli"
      />
    );
    expect(screen.queryByText("Scegli")).not.toBeInTheDocument();
  });
});
