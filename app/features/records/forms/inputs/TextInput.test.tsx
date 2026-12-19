import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import TextInput from "./TextInput";

describe("TextInput", () => {
  it("renders the current value", () => {
    render(<TextInput value="Fireball" onChange={vi.fn()} />);

    expect(screen.getByRole("textbox")).toHaveValue("Fireball");
  });

  it("calls onChange with the new value on input", () => {
    const onChange = vi.fn();
    render(<TextInput value="" onChange={onChange} />);

    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Magic Missile" },
    });

    expect(onChange).toHaveBeenCalledWith("Magic Missile");
  });

  it("renders a label only when one is given", () => {
    const { rerender } = render(<TextInput value="" onChange={vi.fn()} />);
    expect(screen.queryByText("Nome")).not.toBeInTheDocument();

    rerender(<TextInput value="" onChange={vi.fn()} label="Nome" />);
    expect(screen.getByText("Nome")).toBeInTheDocument();
  });

  it("applies the given placeholder", () => {
    render(<TextInput value="" onChange={vi.fn()} placeholder="Cerca..." />);

    expect(screen.getByPlaceholderText("Cerca...")).toBeInTheDocument();
  });

  it("is a plain text field unless told otherwise", () => {
    render(<TextInput value="" onChange={() => {}} label="Name" />);

    expect(screen.getByLabelText("Name")).toHaveAttribute("type", "text");
  });

  // SPEC-022: the account forms' password fields.
  it("takes a type and an autofill hint", () => {
    render(
      <TextInput
        value=""
        onChange={() => {}}
        label="Password"
        inputType="password"
        autoComplete="new-password"
      />
    );

    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("type", "password");
    expect(input).toHaveAttribute("autocomplete", "new-password");
  });
});

// SPEC-044 T4 pinned TextInput before `forms/Field` and `forms/TextInput`
// replaced it; T12 fixed D1 and D8.
describe("TextInput — characterisation (SPEC-044 T4)", () => {
  it("is named by its visible label", () => {
    render(<TextInput value="" label="Name" onChange={vi.fn()} />);
    expect(screen.getByRole("textbox", { name: "Name" })).toBeInTheDocument();
  });

  it("D1: submits under the name and id it is given", () => {
    render(
      <TextInput
        value=""
        label="Name"
        name="castingTime"
        id="castingTime"
        onChange={vi.fn()}
      />
    );
    const input = screen.getByRole("textbox");
    expect(input).toHaveAttribute("name", "castingTime");
    expect(input).toHaveAttribute("id", "castingTime");
  });

  it("D8: is invalid and described by its own error", () => {
    const { rerender } = render(
      <TextInput value="" label="Name" onChange={vi.fn()} />
    );
    expect(screen.getByRole("textbox")).not.toHaveAttribute("aria-invalid");

    rerender(
      <TextInput
        value=""
        label="Name"
        error="Obbligatorio"
        onChange={vi.fn()}
      />
    );
    const input = screen.getByRole("textbox", { name: "Name" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Obbligatorio");
  });
});
