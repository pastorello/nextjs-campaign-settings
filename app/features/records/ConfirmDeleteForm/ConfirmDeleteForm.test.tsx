import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ConfirmDeleteForm } from ".";

describe("ConfirmDeleteForm", () => {
  it("offers cancel, then the delete that confirms", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<ConfirmDeleteForm onCancel={onCancel} onConfirm={onConfirm} />);

    const [cancel, confirm] = screen.getAllByRole("button");
    expect(cancel).toHaveTextContent("cancel");
    expect(confirm).toHaveTextContent("delete");

    fireEvent.click(confirm!);
    expect(onConfirm).toHaveBeenCalled();
    fireEvent.click(cancel!);
    expect(onCancel).toHaveBeenCalled();
  });

  it("says it is deleting while pending", () => {
    render(
      <ConfirmDeleteForm onCancel={vi.fn()} onConfirm={vi.fn()} isPending />
    );

    expect(screen.getByRole("button", { name: "deleting" })).toHaveAttribute(
      "aria-busy",
      "true"
    );
  });
});
