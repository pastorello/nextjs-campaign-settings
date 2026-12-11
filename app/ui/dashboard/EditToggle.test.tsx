import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));
let pathname = "/dashboard/dnd5e/spells";
vi.mock("@/i18n/navigation", () => ({
  usePathname: () => pathname,
  Link: ({ href, ...props }: React.ComponentProps<"a">) => (
    <a href={href} {...props} />
  ),
}));
vi.mock("@/app/lib/hooks/useGameSystem", () => ({ default: () => "dnd5e" }));
let readOnly = false;
vi.mock("./ReadOnlyView", () => ({ useReadOnlyView: () => readOnly }));

import EditToggle from "./EditToggle";

beforeEach(() => {
  readOnly = false;
});

// SPEC-037 §5.2: the pencils left the navigation for the page header.
describe("EditToggle", () => {
  it("offers a DM the admin list from the public one, and the way back", () => {
    pathname = "/dashboard/dnd5e/spells";
    const { unmount } = render(<EditToggle />);
    expect(screen.getByRole("link", { name: "edit" })).toHaveAttribute(
      "href",
      "/dashboard/dnd5e/admin/spells"
    );
    unmount();

    pathname = "/dashboard/dnd5e/admin/spells";
    render(<EditToggle />);
    expect(screen.getByRole("link", { name: "doneEditing" })).toHaveAttribute(
      "href",
      "/dashboard/dnd5e/spells"
    );
  });

  it("offers a player nothing", () => {
    readOnly = true;
    pathname = "/dashboard/dnd5e/spells";
    const { container } = render(<EditToggle />);
    expect(container).toBeEmptyDOMElement();
  });
});
