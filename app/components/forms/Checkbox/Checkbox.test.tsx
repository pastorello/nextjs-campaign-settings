import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { Checkbox } from ".";

describe("Checkbox", () => {
  it("is named by its label", () => {
    render(<Checkbox label="Rituale" />);

    expect(screen.getByRole("checkbox", { name: "Rituale" })).not.toBeChecked();
  });

  it("passes the new state to onChange", () => {
    const onChange = vi.fn();
    render(<Checkbox label="Rituale" checked={false} onChange={onChange} />);

    fireEvent.click(screen.getByRole("checkbox"));

    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("is invalid and described by its hint and error", () => {
    render(
      <Checkbox
        label="Rituale"
        id="ritual"
        hint="Si lancia in dieci minuti"
        error="Obbligatorio"
      />
    );

    const box = screen.getByRole("checkbox", { name: "Rituale" });
    expect(box).toBeInvalid();
    expect(box).toHaveAccessibleDescription(
      "Si lancia in dieci minuti Obbligatorio"
    );
  });

  it("keeps the native attributes it is given", () => {
    render(<Checkbox label="Rituale" name="ritual" disabled />);

    const box = screen.getByRole("checkbox");
    expect(box).toHaveAttribute("name", "ritual");
    expect(box).toBeDisabled();
  });
});
