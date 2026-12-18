import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TextArea } from ".";

describe("TextArea", () => {
  it("passes the typed value to onChange", () => {
    const onChange = vi.fn();
    render(<TextArea aria-label="Note" value="" onChange={onChange} />);

    fireEvent.change(screen.getByRole("textbox", { name: "Note" }), {
      target: { value: "Una riga" },
    });

    expect(onChange).toHaveBeenCalledWith("Una riga");
  });

  it("is taller when isTall", () => {
    const { rerender } = render(<TextArea aria-label="Note" />);
    const box = screen.getByRole("textbox");
    const shortClass = box.className;

    rerender(<TextArea aria-label="Note" isTall />);

    expect(box.className).not.toBe(shortClass);
    expect(box).not.toHaveAttribute("isTall");
  });

  it("keeps the native attributes it is given", () => {
    render(<TextArea aria-label="Note" name="note" required rows={4} />);

    const box = screen.getByRole("textbox", { name: "Note" });
    expect(box).toHaveAttribute("name", "note");
    expect(box).toHaveAttribute("rows", "4");
    expect(box).toBeRequired();
  });
});
