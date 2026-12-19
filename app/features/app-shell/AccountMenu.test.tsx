import { render, screen } from "@testing-library/react";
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
    <AccountMenu isPlayer={false}>
      <button type="button">signOut</button>
    </AccountMenu>
  );
  return screen.getByRole("button", { name: "accountMenu" });
}

// Opening, Escape and light dismiss are the browser's own (native popover):
// e2e/account-menu.spec.ts covers them.
describe("AccountMenu", () => {
  it("is a disclosure button targeting its popover panel", () => {
    const trigger = renderMenu();
    expect(trigger).toHaveAttribute("type", "button");
    const panel = document.getElementById(
      trigger.getAttribute("popovertarget") ?? ""
    );
    expect(panel).toHaveAttribute("popover", "auto");
  });

  it("holds the account links and what it is given", () => {
    renderMenu();
    expect(
      screen
        .getAllByRole("link", { hidden: true })
        .map((link) => link.getAttribute("href"))
    ).toEqual(["/dashboard/dnd5e/account", "/dashboard/dnd5e/credits"]);
    expect(
      screen.getByRole("button", { name: "signOut", hidden: true })
    ).toBeInTheDocument();
  });
});
