import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TextInput } from ".";

describe("TextInput", () => {
  it("is a text field by default", () => {
    render(<TextInput aria-label="Nome" />);

    expect(screen.getByRole("textbox", { name: "Nome" })).toHaveAttribute(
      "type",
      "text"
    );
  });

  it("passes the typed value to onChange", () => {
    const onChange = vi.fn();
    render(<TextInput aria-label="Nome" value="" onChange={onChange} />);

    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Mira" },
    });

    expect(onChange).toHaveBeenCalledWith("Mira");
  });

  it("keeps the native attributes it is given", () => {
    render(<TextInput aria-label="Email" name="email" type="email" required />);

    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input).toHaveAttribute("name", "email");
    expect(input).toHaveAttribute("type", "email");
    expect(input).toBeRequired();
  });
});
