import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// SPEC-037's edit toggle reads next-intl's navigation, which the unit
// environment cannot load; `EditToggle.test.tsx` covers it.
vi.mock("@/app/ui/dashboard/EditToggle", () => ({ default: () => null }));

vi.mock("next-intl/server", () => ({
  getTranslations: () =>
    Promise.resolve((key: string, values?: Record<string, unknown>) =>
      values ? `${key}:${JSON.stringify(values)}` : key
    ),
}));

// This suite is about ListPage's own layout — the count and its role=status
// wrapper — so the child controls (each with their own suite) are stubbed.
vi.mock("../search", () => ({
  default: () => <div data-testid="search" />,
}));
vi.mock("../buttons/ResetSearchButton", () => ({
  ResetButton: () => <button>reset</button>,
}));
vi.mock("../components/pagination", () => ({
  default: () => <div data-testid="pagination" />,
}));
vi.mock("../buttons/BaseButton", () => ({
  default: ({ children }: { children: React.ReactNode }) => (
    <button>{children}</button>
  ),
}));

import { ListPage } from "./ListPage";

describe("ListPage", () => {
  // TD-135: the "N of M items found" counter changes as the DM types or
  // filters, with nothing telling a screen reader it changed at all.
  it("puts the item count in a role=status element", async () => {
    render(
      await ListPage({
        title: "Spells",
        searchPlaceholder: "Search...",
        itemCount: {
          total: 361,
          filtered: 6,
          totalPages: 13,
          filteredPages: 1,
        },
        itemNamePlural: "spells",
        itemNameSingular: "spell",
        emptyTitle: "No spells yet",
        emptyDescription: "The spells of your world.",
        children: null,
      })
    );

    const status = screen.getByRole("status");
    expect(status).toHaveTextContent(
      'count:{"filtered":6,"total":361,"item":"spells"}'
    );
  });

  // SPEC-037 §5.6: the three states of a list with nothing in it.
  const renderWithCount = async (total: number, filtered: number) =>
    render(
      await ListPage({
        title: "Spells",
        searchPlaceholder: "Search...",
        itemCount: {
          total,
          filtered,
          totalPages: 1,
          filteredPages: 1,
        },
        itemNamePlural: "spells",
        itemNameSingular: "spell",
        emptyTitle: "No spells yet",
        emptyDescription: "The spells of your world.",
        children: <div data-testid="library" />,
      })
    );

  it("shows the section's empty state, not the library, when it holds nothing", async () => {
    await renderWithCount(0, 0);

    expect(
      screen.getByRole("heading", { name: "No spells yet" })
    ).toBeInTheDocument();
    expect(screen.getByText("The spells of your world.")).toBeInTheDocument();
    expect(screen.queryByTestId("library")).toBeNull();
  });

  it("keeps the library and its filters, then offers to reset, when only the filters emptied it", async () => {
    await renderWithCount(12, 0);

    expect(screen.getByTestId("library")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "filteredTitle" })
    ).toBeInTheDocument();
    expect(screen.getByTestId("empty-state")).toHaveTextContent("reset");
  });

  it("shows no empty state when something matches", async () => {
    await renderWithCount(12, 3);

    expect(screen.getByTestId("library")).toBeInTheDocument();
    expect(screen.queryByTestId("empty-state")).toBeNull();
  });
});
