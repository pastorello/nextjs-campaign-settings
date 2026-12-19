import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import CheckboxInput from "./CheckboxInput";

describe("CheckboxInput", () => {
  it("renders unchecked when value is not true", () => {
    render(<CheckboxInput label="Rituale" value={false} onChange={vi.fn()} />);

    expect(screen.getByRole("checkbox")).not.toBeChecked();
  });

  it("renders checked when value is true", () => {
    render(<CheckboxInput label="Rituale" value={true} onChange={vi.fn()} />);

    expect(screen.getByRole("checkbox")).toBeChecked();
  });

  it("treats any non-true value as unchecked", () => {
    render(<CheckboxInput label="Rituale" value="" onChange={vi.fn()} />);

    expect(screen.getByRole("checkbox")).not.toBeChecked();
  });

  it("calls onChange when clicked", () => {
    const onChange = vi.fn();
    render(<CheckboxInput label="Rituale" value={false} onChange={onChange} />);

    fireEvent.click(screen.getByRole("checkbox"));

    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("renders the given label", () => {
    render(<CheckboxInput label="Rituale" value={false} onChange={vi.fn()} />);

    expect(screen.getByText("Rituale")).toBeInTheDocument();
  });

  it("submits under its name and is described by its own error (SPEC-044 T12c)", () => {
    render(
      <CheckboxInput
        label="Rituale"
        value={false}
        onChange={vi.fn()}
        name="ritual"
        id="ritual"
        error="Obbligatorio"
      />
    );

    const box = screen.getByRole("checkbox", { name: "Rituale" });
    expect(box).toHaveAttribute("name", "ritual");
    expect(box).toHaveAttribute("id", "ritual");
    expect(box).toBeInvalid();
    expect(box).toHaveAccessibleDescription("Obbligatorio");
  });
});
