import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import BaseButton from "./index";
import ButtonState from "./ButtonState";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

// TD-134: a filter chip only ever gained a background colour when selected —
// aria-pressed stayed unset, so a screen reader user had no way to tell which
// chip was active. `isToggle` opts a button into that mapping; plain action
// buttons (save, delete, ...) never set it, and must not gain aria-pressed
// as a side effect of an unrelated buttonState (e.g. Loading).
describe("BaseButton — aria-pressed (TD-134)", () => {
  it("sets no aria-pressed by default, even when buttonState is Active", () => {
    render(
      <BaseButton onClick={vi.fn()} buttonState={ButtonState.Active}>
        Bard
      </BaseButton>
    );

    expect(screen.getByRole("button")).not.toHaveAttribute("aria-pressed");
  });

  it("reflects ButtonState.Active as aria-pressed=true on a toggle button", () => {
    render(
      <BaseButton onClick={vi.fn()} buttonState={ButtonState.Active} isToggle>
        Bard
      </BaseButton>
    );

    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  });

  it("reflects ButtonState.Default as aria-pressed=false on a toggle button", () => {
    render(
      <BaseButton onClick={vi.fn()} buttonState={ButtonState.Default} isToggle>
        Bard
      </BaseButton>
    );

    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "false");
  });

  it("does not mark a loading toggle button as pressed", () => {
    render(
      <BaseButton onClick={vi.fn()} buttonState={ButtonState.Loading} isToggle>
        Bard
      </BaseButton>
    );

    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "false");
  });

  it("applies the same mapping to a submit (no-onClick) toggle button", () => {
    render(
      <BaseButton buttonState={ButtonState.Active} isToggle>
        Bard
      </BaseButton>
    );

    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  });

  it("applies the same mapping to a link-rendered toggle button", () => {
    render(
      <BaseButton to="/spells" buttonState={ButtonState.Active} isToggle>
        Bard
      </BaseButton>
    );

    expect(screen.getByRole("link")).toHaveAttribute("aria-pressed", "true");
  });
});

// SPEC-033 T1: an export is a file response. `next/link` would prefetch it
// and route to it client-side; a download is a plain anchor.
describe("BaseButton — download links (SPEC-033 T1)", () => {
  it("renders a plain anchor that downloads", () => {
    render(
      <BaseButton to="/api/export/spells?id=3" download ariaLabel="Export Aid">
        icon
      </BaseButton>
    );

    const link = screen.getByRole("link", { name: "Export Aid" });
    expect(link).toHaveAttribute("href", "/api/export/spells?id=3");
    expect(link).toHaveAttribute("download");
  });

  it("leaves an ordinary link to next/link, without download", () => {
    render(<BaseButton to="/dashboard">Home</BaseButton>);

    expect(screen.getByRole("link")).not.toHaveAttribute("download");
  });
});

// SPEC-044 T4: what BaseButton does today, pinned before `Button` replaces it.
// Lines marked with a defect id (D3–D6) are the behaviour T5 changes.
describe("BaseButton — characterisation (SPEC-044 T4)", () => {
  it("is a type=button that calls onClick once when it has onClick", () => {
    const onClick = vi.fn();
    render(<BaseButton onClick={onClick}>Save</BaseButton>);
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toHaveAttribute("type", "button");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("D3: is an implicit submit, and submits its form, without onClick", () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <BaseButton>Send</BaseButton>
      </form>
    );
    const button = screen.getByRole("button", { name: "Send" });
    expect(button).toHaveAttribute("type", "submit");
    fireEvent.click(button);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("D4: is disabled, and shows a spinner, while loading", () => {
    const { container } = render(
      <BaseButton onClick={vi.fn()} buttonState={ButtonState.Loading}>
        Save
      </BaseButton>
    );
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    expect(container.querySelector("svg.animate-spin")).not.toBeNull();
  });

  it("is disabled by the disabled prop and by ButtonState.Disabled", () => {
    render(
      <>
        <BaseButton onClick={vi.fn()} disabled>
          A
        </BaseButton>
        <BaseButton onClick={vi.fn()} buttonState={ButtonState.Disabled}>
          B
        </BaseButton>
      </>
    );
    expect(screen.getByRole("button", { name: "A" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "B" })).toBeDisabled();
  });

  it("D6: wraps its content in a div inside the button", () => {
    render(<BaseButton onClick={vi.fn()}>Save</BaseButton>);
    expect(
      screen.getByRole("button", { name: "Save" }).querySelector("div")
    ).toHaveTextContent("Save");
  });

  it("takes its accessible name from ariaLabel", () => {
    render(<BaseButton onClick={vi.fn()} ariaLabel="Sort by name" />);
    expect(
      screen.getByRole("button", { name: "Sort by name" })
    ).toBeInTheDocument();
  });

  it("renders a link, unfocusable and aria-disabled, when disabled with to", () => {
    render(
      <BaseButton to="/spells" disabled>
        Spells
      </BaseButton>
    );
    const link = screen.getByText("Spells").closest("a");
    expect(link).toHaveAttribute("href", "/spells");
    expect(link).toHaveAttribute("aria-disabled", "true");
    expect(link).toHaveAttribute("tabindex", "-1");
  });
});
