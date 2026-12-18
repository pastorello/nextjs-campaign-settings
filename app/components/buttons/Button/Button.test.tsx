import { fireEvent, render, screen } from "@testing-library/react";
import type { FormEvent } from "react";
import { describe, expect, it, vi } from "vitest";

import { Button } from ".";

describe("Button", () => {
  it("is type=button by default and calls onClick", () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toHaveAttribute("type", "button");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("D3: does not submit its form unless asked to", () => {
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Button>Add row</Button>
        <Button type="submit">Send</Button>
      </form>
    );
    fireEvent.click(screen.getByRole("button", { name: "Add row" }));
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("D4: stays focusable while pending, says it is busy, ignores clicks", () => {
    const onClick = vi.fn();
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Button type="submit" isPending onClick={onClick}>
          Saving
        </Button>
      </form>
    );
    const button = screen.getByRole("button", { name: "Saving" });
    expect(button).toBeEnabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toHaveAttribute("aria-disabled", "true");
    button.focus();
    expect(button).toHaveFocus();
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("is disabled through the native attribute", () => {
    render(<Button disabled>Save</Button>);
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("passes aria-pressed through for a toggle", () => {
    render(<Button aria-pressed>Level 1</Button>);
    expect(
      screen.getByRole("button", { name: "Level 1", pressed: true })
    ).toBeInTheDocument();
  });

  it("D6: puts its content straight in the button, with no div", () => {
    render(<Button>Save</Button>);
    expect(
      screen.getByRole("button", { name: "Save" }).querySelector("div")
    ).toBeNull();
  });

  it("D10: is at least 44 px tall, 56 px when large", () => {
    render(
      <>
        <Button>Medium</Button>
        <Button size="lg">Large</Button>
      </>
    );
    expect(screen.getByRole("button", { name: "Medium" })).toHaveClass(
      "min-h-11"
    );
    expect(screen.getByRole("button", { name: "Large" })).toHaveClass(
      "min-h-14"
    );
  });
});
