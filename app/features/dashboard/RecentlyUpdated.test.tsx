import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import RecentlyUpdated from "./RecentlyUpdated";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
  useFormatter: () => ({ relativeTime: () => "2 hours ago" }),
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, ...props }: React.ComponentProps<"a">) => (
    <a href={href} {...props} />
  ),
}));
vi.mock("@/app/lib/hooks/useGameSystem", () => ({
  default: () => "dnd5e",
}));

const now = new Date("2026-12-16T12:00:00Z");

describe("RecentlyUpdated", () => {
  it("renders nothing without records", () => {
    const { container } = render(<RecentlyUpdated items={[]} now={now} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("links each record to where it opens, with its time", () => {
    render(
      <RecentlyUpdated
        now={now}
        items={[
          {
            domain: "dhClasses",
            id: 7,
            name: "Bardo",
            updatedAt: new Date("2026-12-16T10:00:00Z"),
          },
        ]}
      />
    );
    expect(screen.getByRole("link", { name: "Bardo" })).toHaveAttribute(
      "href",
      expect.stringContaining("/classes/7")
    );
    expect(screen.getByRole("listitem").querySelector("time")).toHaveAttribute(
      "dateTime",
      "2026-12-16T10:00:00.000Z"
    );
    expect(screen.getByText("2 hours ago")).toBeInTheDocument();
  });
});
