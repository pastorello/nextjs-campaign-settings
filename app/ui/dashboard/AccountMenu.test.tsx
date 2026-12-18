import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/i18n/navigation", () => ({
  usePathname: () => "/dashboard/dnd5e/spells",
  Link: ({ href, ...props }: React.ComponentProps<"a">) => (
    <a href={href} {...props} />
  ),
}));
vi.mock("@/app/lib/hooks/useGameSystem", () => ({ default: () => "dnd5e" }));

import AccountMenu from "./AccountMenu";

function renderMenu() {
  render(
    <>
      <AccountMenu player={false}>
        <button type="button">signOut</button>
      </AccountMenu>
      <p>outside</p>
    </>
  );
  return screen.getByRole("button", { name: "accountMenu" });
}

// SPEC-044 T4: what AccountMenu does today, pinned before T16's
// DisclosureMenu (popover) replaces its hand-written open/close.
describe("AccountMenu — characterisation (SPEC-044 T4)", () => {
  it("is a closed disclosure button that controls its panel", () => {
    const trigger = renderMenu();
    expect(trigger).toHaveAttribute("type", "button");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("opens on click, with the account links and what it is given", () => {
    const trigger = renderMenu();
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const panel = document.getElementById(
      trigger.getAttribute("aria-controls") ?? ""
    );
    expect(panel).not.toBeNull();
    expect(
      screen.getAllByRole("link").map((link) => link.getAttribute("href"))
    ).toEqual(["/dashboard/dnd5e/account", "/dashboard/dnd5e/credits"]);
    expect(screen.getByRole("button", { name: "signOut" })).toBeVisible();
  });

  it("closes on Escape and gives focus back to its button", () => {
    const trigger = renderMenu();
    fireEvent.click(trigger);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
  });

  it("closes on a pointer press outside it, and not inside it", () => {
    const trigger = renderMenu();
    fireEvent.click(trigger);
    fireEvent.pointerDown(screen.getByRole("button", { name: "signOut" }));
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    fireEvent.pointerDown(screen.getByText("outside"));
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("toggles closed on a second click", () => {
    const trigger = renderMenu();
    fireEvent.click(trigger);
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });
});
