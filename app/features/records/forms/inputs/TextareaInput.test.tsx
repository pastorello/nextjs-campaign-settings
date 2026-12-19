import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import TextareaInput from "./TextareaInput";

describe("TextareaInput", () => {
  it("renders the current value", () => {
    render(
      <TextareaInput
        value="A tale of two cities"
        onChange={vi.fn()}
        label="Descrizione"
      />
    );

    expect(screen.getByRole("textbox")).toHaveValue("A tale of two cities");
  });

  it("calls onChange with the new value on input", () => {
    const onChange = vi.fn();
    render(<TextareaInput value="" onChange={onChange} label="Descrizione" />);

    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "New text" },
    });

    expect(onChange).toHaveBeenCalledWith("New text");
  });

  it("renders the given label", () => {
    render(<TextareaInput value="" onChange={vi.fn()} label="Descrizione" />);

    expect(screen.getByText("Descrizione")).toBeInTheDocument();
  });

  it("applies the given placeholder", () => {
    render(
      <TextareaInput
        value=""
        onChange={vi.fn()}
        label="Descrizione"
        placeholder="Scrivi qui..."
      />
    );

    expect(screen.getByPlaceholderText("Scrivi qui...")).toBeInTheDocument();
  });

  it("uses the default height when not marked tall", () => {
    render(<TextareaInput value="" onChange={vi.fn()} label="Descrizione" />);

    expect(screen.getByRole("textbox")).toHaveClass("h-38");
  });

  it("grows to a taller box when tall (TD-120, long-form fields)", () => {
    render(
      <TextareaInput value="" onChange={vi.fn()} label="Descrizione" isTall />
    );

    expect(screen.getByRole("textbox")).toHaveClass("h-70");
  });

  it("describes the box with the given help text (SPEC-041)", () => {
    render(
      <TextareaInput
        value=""
        onChange={vi.fn()}
        label="Altri nomi"
        help="Uno per riga"
      />
    );

    expect(screen.getByRole("textbox")).toHaveAccessibleDescription(
      "Uno per riga"
    );
  });

  it("renders no help line without help text", () => {
    render(<TextareaInput value="" onChange={vi.fn()} label="Note" />);

    expect(screen.getByRole("textbox")).not.toHaveAccessibleDescription();
  });

  it("submits under its name and is described by its own error (SPEC-044 T12c)", () => {
    render(
      <TextareaInput
        value=""
        onChange={vi.fn()}
        label="Descrizione"
        name="description"
        id="description"
        error="Obbligatorio"
      />
    );

    const box = screen.getByRole("textbox", { name: "Descrizione" });
    expect(box).toHaveAttribute("name", "description");
    expect(box).toBeInvalid();
    expect(box).toHaveAccessibleDescription("Obbligatorio");
  });
});
