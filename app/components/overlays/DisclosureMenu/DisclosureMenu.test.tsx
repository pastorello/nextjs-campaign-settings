import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DisclosureMenu } from ".";

function renderMenu(dismissKey = "/a") {
  return render(
    <DisclosureMenu
      label="Account"
      trigger={<span aria-hidden="true">@</span>}
      triggerClassName=""
      dismissKey={dismissKey}
    >
      <a href="#account">Profilo</a>
    </DisclosureMenu>
  );
}

describe("DisclosureMenu", () => {
  it("is a named button that targets its own auto popover", () => {
    renderMenu();
    const trigger = screen.getByRole("button", { name: "Account" });
    expect(trigger).toHaveAttribute("type", "button");
    const panel = document.getElementById(
      trigger.getAttribute("popovertarget") ?? ""
    );
    expect(panel).toHaveAttribute("popover", "auto");
    expect(panel).toContainElement(screen.getByRole("link", { hidden: true }));
  });

  it("is not an ARIA menu", () => {
    renderMenu();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("button")).not.toHaveAttribute("aria-haspopup");
  });

  it("closes when its dismiss key changes", () => {
    const hide = vi.spyOn(HTMLElement.prototype, "hidePopover");
    const { rerender } = renderMenu("/a");
    hide.mockClear();
    rerender(
      <DisclosureMenu
        label="Account"
        trigger="@"
        triggerClassName=""
        dismissKey="/b"
      >
        <a href="#account">Profilo</a>
      </DisclosureMenu>
    );
    expect(hide).toHaveBeenCalledTimes(1);
    hide.mockRestore();
  });
});
