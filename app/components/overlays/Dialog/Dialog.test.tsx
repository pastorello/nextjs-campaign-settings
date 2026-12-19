import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { Dialog } from ".";

function Opener() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)}>
        Open
      </button>
      {isOpen && (
        <Dialog title="Delete spell" onClose={() => setIsOpen(false)}>
          <button type="button" onClick={() => setIsOpen(false)}>
            Cancel
          </button>
        </Dialog>
      )}
    </>
  );
}

describe("Dialog", () => {
  it("is a modal dialog named by its title and described by its description", () => {
    render(
      <Dialog
        title="Delete spell"
        description="This cannot be undone."
        onClose={vi.fn()}
      >
        body
      </Dialog>
    );
    const dialog = screen.getByRole("dialog", { name: "Delete spell" });
    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveAccessibleDescription("This cannot be undone.");
  });

  it("asks to close on a close request (Esc, or a click outside)", () => {
    const onClose = vi.fn();
    render(
      <Dialog title="Delete spell" onClose={onClose}>
        body
      </Dialog>
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("closedby", "any");
    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("gives focus back to the opener when it closes", () => {
    render(<Opener />);
    const opener = screen.getByRole("button", { name: "Open" });
    opener.focus();
    fireEvent.click(opener);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("D2: paints one backdrop and sizes the panel itself", () => {
    render(
      <Dialog title="Delete spell" size="sm" onClose={vi.fn()}>
        body
      </Dialog>
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog.className).toContain("backdrop:");
    expect(dialog.className).toContain("max-w-[min(25rem");
    expect(document.body.querySelectorAll(".fixed.inset-0")).toHaveLength(0);
  });
});
