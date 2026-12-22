import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import SpellMetaField from "@/app/lib/definitions/enums/spells/SpellMetaField";
import NpcMetaField from "@/app/lib/definitions/enums/npc/NpcMetaField";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, values?: Record<string, unknown>) =>
    values ? `${key}:${values.field as string}` : key,
}));

// The debounce is an implementation detail of how fast repeated filter
// clicks reach the URL, not something this suite is testing — mocked to a
// synchronous passthrough so assertions don't need fake timers.
vi.mock("use-debounce", () => ({
  useDebouncedCallback: (fn: (...args: unknown[]) => void) => fn,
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

    expect(replace).toHaveBeenCalledWith(expect.stringContaining("sort=desc"));
    expect(replace).toHaveBeenCalledWith(
      expect.stringContaining(
        // Regression test: this used to write `fieldSort`, a param name
        // `getQuery.ts` never read — every per-column named sort was
        // silently a no-op (found while wiring SPEC-008 T6's location sort).
        `sortFields=${encodeURIComponent(JSON.stringify({ classes: "desc" }))}`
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
});
