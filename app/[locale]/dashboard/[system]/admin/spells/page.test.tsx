import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// SPEC-037's edit toggle reads next-intl's navigation, which the unit
// environment cannot load; `EditToggle.test.tsx` covers it.
vi.mock("@/app/features/app-shell/EditToggle", () => ({ default: () => null }));

import PageType from "@/app/lib/definitions/types/PageType";

// Representative of the admin list-page pattern shared by admin/deities,
// admin/magicitems and admin/npc: a generateMetadata call, an item-count
// fetch, and composition of Search/ButtonLink/ResetButton/EntityList/
// Pagination around a "new" route. One domain covers the shape (TD-45).

vi.mock("next-intl/server", () => ({
  getTranslations: () => Promise.resolve((key: string) => key),
}));

const getSpellsCount = vi.fn<(...args: unknown[]) => unknown>();
vi.mock("@/app/lib/data/spells/getSpellsCount", () => ({
  getSpellsCount: (...args: unknown[]) => getSpellsCount(...args),
}));

vi.mock("@/app/features/records/list/ListPagination", () => ({
  default: ({ totalPages }: { totalPages: number }) => (
    <div data-testid="pagination">{totalPages}</div>
  ),
}));
vi.mock("@/app/features/records/filters/search", () => ({
  default: ({ placeholder }: { placeholder: string }) => (
    <input data-testid="search" placeholder={placeholder} />
  ),
}));
vi.mock("@/app/features/records/filters/ResetSearchButton", () => ({
  ResetButton: () => <button type="button">reset</button>,
}));
vi.mock("@/app/features/records/list/EntityList", () => ({
  default: ({ pageType }: { pageType: PageType }) => (
    <div data-testid="entity-list">{pageType}</div>
  ),
}));
// The edit form reaches Server Actions and auth; its own suite covers it.
vi.mock("@/app/features/spells/SpellForm", () => ({ default: () => null }));

import Page, { generateMetadata } from "./page";

const params = Promise.resolve({ system: "dnd5e" });

describe("admin spells Page (admin list-page pattern)", () => {
  it("titles the page from the spells.page catalogue", async () => {
    const metadata = await generateMetadata();

    expect(metadata.title).toBe("title");
  });

  it("fetches the item count, links the new-item button, and renders EntityList + Pagination for Spell", async () => {
    getSpellsCount.mockResolvedValue({
      filtered: 2,
      total: 5,
      filteredPages: 4,
    });
    const searchParams = Promise.resolve({ query: "acid", page: "2" });

    render(await Page({ params, searchParams }));

    expect(getSpellsCount).toHaveBeenCalledWith({ query: "acid", page: "2" });
    expect(screen.getByText("newItemButton").closest("a")).toHaveAttribute(
      "href",
      "spells/new"
    );
    expect(screen.getByTestId("entity-list")).toHaveTextContent(PageType.Spell);
    expect(screen.getByTestId("pagination")).toHaveTextContent("4");
  });

  it("falls back to an empty search and page 1 when searchParams is undefined", async () => {
    getSpellsCount.mockResolvedValue({
      filtered: 0,
      total: 0,
      filteredPages: 0,
    });

    render(await Page({ params }));

    expect(getSpellsCount).toHaveBeenCalledWith({});
  });
});
