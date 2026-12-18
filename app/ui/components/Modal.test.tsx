import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import Modal from "./Modal";

// SPEC-044 T4: what Modal does today, pinned before T10's `overlays/Dialog`
// on a native <dialog> replaces it. D2 is the defect T10 fixes.
describe("Modal — characterisation (SPEC-044 T4)", () => {
  it("renders nothing while closed", () => {
    render(
      <Modal isOpen={false} setIsOpen={vi.fn()} title="Edit spell">
        body
      </Modal>
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("is a dialog named by its title and described by its description", () => {
    render(
      <Modal
        isOpen
        setIsOpen={vi.fn()}
        title="Edit spell"
        description="Change the spell's fields."
      >
        body
      </Modal>
    );
    const dialog = screen.getByRole("dialog", { name: "Edit spell" });
    expect(dialog).toHaveAccessibleDescription("Change the spell's fields.");
    expect(dialog).toHaveTextContent("body");
  });

  it("asks to close on Escape", () => {
    const setIsOpen = vi.fn();
    render(
      <Modal isOpen setIsOpen={setIsOpen} title="Edit spell">
        <button type="button">inside</button>
      </Modal>
    );
    fireEvent.keyDown(screen.getByRole("button", { name: "inside" }), {
      key: "Escape",
    });
    expect(setIsOpen).toHaveBeenCalledWith(false);
  });

  it("D2: draws two backdrops and puts the width on the dialog root", () => {
    render(
      <Modal isOpen setIsOpen={vi.fn()} title="Edit spell" size="small">
        body
      </Modal>
    );
    expect(
      document.querySelectorAll(".fixed.inset-0.bg-ink\\/40")
    ).toHaveLength(2);
    expect(document.querySelector(".z-1200")).toHaveClass("w-[400px]");
  });
});
