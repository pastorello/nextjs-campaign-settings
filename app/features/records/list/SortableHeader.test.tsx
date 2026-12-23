import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import SpellMetaField from "@/app/lib/definitions/enums/spells/SpellMetaField";
import NpcMetaField from "@/app/lib/definitions/enums/npc/NpcMetaField";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, values?: Record<string, unknown>) =>
    values ? `${key}:${values.field as string}` : key,
}));

const replace = vi.fn();
let searchParams = new URLSearchParams();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/dashboard/dnd5e/spells",
  useSearchParams: () => searchParams,
}));

import SortableHeader from "./SortableHeader";
import chooseOption from "@/app/lib/test/chooseOption";

// Headless UI's Listbox measures itself with ResizeObserver on selection,
// which jsdom does not implement — the same gap Select's own suite avoids by
// never actually choosing an option. This suite does, to cover onFilter.
global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

describe("SortableHeader", () => {
  it("renders a plain label with no filter control when isFiltrable is false", () => {
    searchParams = new URLSearchParams();
    render(<SortableHeader label="Name" fieldKey="name" isFiltrable={false} />);

    expect(screen.getByText("Name")).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("renders a filter select for a filtrable field with declared options", () => {
    searchParams = new URLSearchParams();
    render(
      <SortableHeader
        label="Classes"
        fieldKey={SpellMetaField.classes}
        isFiltrable={true}
      />
    );

    expect(
      screen.getByRole("combobox", { name: "Classes" })
    ).toBeInTheDocument();
  });

  // TD-189: a hand-written `?classes=abc` threw during render, and the
  // admin list showed its error boundary instead of the table.
  it("renders when an array field's URL value is not JSON", () => {
    searchParams = new URLSearchParams("classes=abc");
    render(
      <SortableHeader label="Classes" fieldKey={SpellMetaField.classes} />
    );

    expect(
      screen.getByRole("combobox", { name: "Classes" })
    ).toBeInTheDocument();
  });

  it("hides the sort button when isSortable is false", () => {
    searchParams = new URLSearchParams();
    render(
      <SortableHeader
        label="Classes"
        fieldKey={SpellMetaField.classes}
        isSortable={false}
      />
    );

    expect(screen.queryByRole("button", { name: /ariaLabel/ })).toBeNull();
  });

  it("clicking the sort button writes sort and sortFields params to the URL", () => {
    searchParams = new URLSearchParams();
    render(
      <SortableHeader label="Classes" fieldKey={SpellMetaField.classes} />
    );

    fireEvent.click(screen.getByRole("button", { name: /ariaLabel/ }));

    expect(replace).toHaveBeenCalledWith(expect.stringContaining("sort=asc"));
    expect(replace).toHaveBeenCalledWith(
      expect.stringContaining(
        // Regression test: this used to write `fieldSort`, a param name
        // `getQuery.ts` never read — every per-column named sort was
        // silently a no-op (found while wiring SPEC-008 T6's location sort).
        `sortFields=${encodeURIComponent(JSON.stringify({ classes: "asc" }))}`
      )
    );
  });

  it("selecting a filter option writes the field's param and resets the page", () => {
    searchParams = new URLSearchParams();
    render(
      <SortableHeader label="Classes" fieldKey={SpellMetaField.classes} />
    );

    chooseOption(
      screen.getByRole("combobox", { name: "Classes" }),
      "spells.classes.bard"
    );

    expect(replace).toHaveBeenCalledWith(
      "/dashboard/dnd5e/spells?classes=0&page=1"
    );
  });

  // Regression test for TD-78: SPEC-006 T7 moved `npc.faction` from a static
  // `options` list to `optionTable: "faction"`, and this header — which only
  // read `options` — silently lost the NPC list's Fazione filter.
  it("offers a table-backed field's rows from the bundle and filters by the chosen id", () => {
    searchParams = new URLSearchParams();
    render(
      <SortableHeader
        label="Fazione"
        fieldKey={NpcMetaField.faction}
        optionBundle={{
          faction: [
            { value: 3, label: "Gilda dei Ladri" },
            { value: 5, label: "Ordine del Sole" },
          ],
        }}
      />
    );

    const filter = screen.getByRole("combobox", { name: "Fazione" });
    expect(screen.getByText("Ordine del Sole")).toBeInTheDocument();
    chooseOption(filter, "Gilda dei Ladri");

    expect(replace).toHaveBeenCalledWith(
      "/dashboard/dnd5e/spells?faction=3&page=1"
    );
  });

  it("degrades a table-backed field with no bundle to the bare header option", () => {
    searchParams = new URLSearchParams();
    render(<SortableHeader label="Fazione" fieldKey={NpcMetaField.faction} />);

    expect(
      within(screen.getByRole("combobox", { name: "Fazione" })).getAllByRole(
        "option"
      )
    ).toHaveLength(1);
  });

  // TD-184: the arrow showed whether the column was *filtered*, and the next
  // click followed whichever column had been sorted last.
  describe("the sort arrow", () => {
    const sortButton = () => screen.getByRole("button", { name: /ariaLabel/ });
    const icon = () => sortButton().querySelector("svg")!.classList.value;
    const lastSort = () => {
      const url = replace.mock.lastCall?.[0] as string;
      return new URLSearchParams(url.split("?")[1]).get("sortFields");
    };

    it.each([
      ["asc", "lucide-chevron-up", "desc"],
      ["desc", "lucide-chevron-down", "asc"],
    ])("sorted %s shows its arrow and turns round", (order, shown, next) => {
      searchParams = new URLSearchParams({
        sort: order,
        sortFields: JSON.stringify({ level: order }),
      });
      render(<SortableHeader label="Level" fieldKey={SpellMetaField.level} />);

      expect(icon()).toMatch(new RegExp(`${shown}(\\s|$)`));
      fireEvent.click(sortButton());
      expect(lastSort()).toBe(JSON.stringify({ level: next }));
    });

    it("shows none on a filtered column that is not sorted", () => {
      searchParams = new URLSearchParams({ level: "2" });
      render(<SortableHeader label="Level" fieldKey={SpellMetaField.level} />);

      expect(icon()).toContain("lucide-chevrons-up-down");
    });

    it("starts ascending when another column was sorted ascending", () => {
      searchParams = new URLSearchParams({
        sort: "asc",
        sortFields: JSON.stringify({ classes: "asc" }),
      });
      render(<SortableHeader label="Level" fieldKey={SpellMetaField.level} />);

      expect(icon()).toContain("lucide-chevrons-up-down");
      fireEvent.click(sortButton());
      expect(lastSort()).toBe(JSON.stringify({ level: "asc" }));
    });

    it("shows the name column's order on a list nobody has sorted", () => {
      searchParams = new URLSearchParams();
      render(
        <SortableHeader label="Name" fieldKey="name" isFiltrable={false} />
      );

      expect(icon()).toMatch(/lucide-chevron-up(\s|$)/);
      fireEvent.click(sortButton());
      expect(lastSort()).toBe(JSON.stringify({ name: "desc" }));
    });

    it("ignores a hand-written sortFields", () => {
      searchParams = new URLSearchParams("sortFields=abc");
      render(<SortableHeader label="Level" fieldKey={SpellMetaField.level} />);

      expect(icon()).toContain("lucide-chevrons-up-down");
    });
  });
});
