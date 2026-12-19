import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useRovingFocus } from "./useRovingFocus";

function Toolbar() {
  const { onKeyDown, itemProps } = useRovingFocus(3);
  return (
    <div role="toolbar" onKeyDown={onKeyDown}>
      {["a", "b", "c"].map((name, index) => (
        <button key={name} type="button" {...itemProps(index)}>
          {name}
        </button>
      ))}
    </div>
  );
}

describe("useRovingFocus", () => {
  it("leaves one tab stop and moves it with the arrows, wrapping", () => {
    render(<Toolbar />);
    const [a, b, c] = screen.getAllByRole("button");
    expect(a).toHaveAttribute("tabindex", "0");
    expect(b).toHaveAttribute("tabindex", "-1");
    a!.focus();
    fireEvent.keyDown(a!, { key: "ArrowLeft" });
    expect(c).toHaveFocus();
    expect(c).toHaveAttribute("tabindex", "0");
    fireEvent.keyDown(c!, { key: "ArrowRight" });
    expect(a).toHaveFocus();
  });

  it("jumps to the ends with Home and End", () => {
    render(<Toolbar />);
    const [a, , c] = screen.getAllByRole("button");
    a!.focus();
    fireEvent.keyDown(a!, { key: "End" });
    expect(c).toHaveFocus();
    fireEvent.keyDown(c!, { key: "Home" });
    expect(a).toHaveFocus();
  });
});
