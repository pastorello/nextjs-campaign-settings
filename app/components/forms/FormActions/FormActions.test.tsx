import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { FormActions } from ".";

describe("FormActions", () => {
  it("submits the surrounding form, and cancels without submitting", () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) =>
      event.preventDefault()
    );
    const onCancel = vi.fn();
    render(
      <form onSubmit={onSubmit}>
        <FormActions
          submitLabel="Salva"
          cancelLabel="Annulla"
          onCancel={onCancel}
        />
      </form>
    );

    fireEvent.click(screen.getByRole("button", { name: "Annulla" }));
    expect(onCancel).toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Salva" }));
    expect(onSubmit).toHaveBeenCalled();
  });

  it("puts cancel first and the action last", () => {
    render(
      <FormActions
        submitLabel="Salva"
        cancelLabel="Annulla"
        onCancel={vi.fn()}
      />
    );

    expect(
      screen.getAllByRole("button").map((button) => button.textContent)
    ).toEqual(["Annulla", "Salva"]);
  });

  it("calls onSubmit instead of submitting when given one", () => {
    const onSubmit = vi.fn();
    render(
      <FormActions
        submitLabel="Elimina"
        cancelLabel="Annulla"
        onCancel={vi.fn()}
        onSubmit={onSubmit}
        isDestructive
      />
    );

    const action = screen.getByRole("button", { name: "Elimina" });
    expect(action).toHaveAttribute("type", "button");
    fireEvent.click(action);
    expect(onSubmit).toHaveBeenCalled();
  });

  it("while pending, keeps the action busy and cancel disabled", () => {
    render(
      <FormActions
        submitLabel="Salva"
        cancelLabel="Annulla"
        onCancel={vi.fn()}
        isPending
      />
    );

    expect(screen.getByRole("button", { name: "Salva" })).toHaveAttribute(
      "aria-busy",
      "true"
    );
    expect(screen.getByRole("button", { name: "Annulla" })).toBeDisabled();
  });

  it("cancels through a link when given cancelHref", () => {
    render(
      <FormActions
        submitLabel="Salva"
        cancelLabel="Annulla"
        cancelHref="/dashboard/dnd5e/admin/spells"
        onCancel={vi.fn()}
      />
    );

    expect(screen.getByRole("link", { name: "Annulla" })).toHaveAttribute(
      "href",
      "/dashboard/dnd5e/admin/spells"
    );
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });
});
