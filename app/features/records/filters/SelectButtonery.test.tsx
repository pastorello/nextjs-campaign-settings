import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import SpellMetaField from "@/app/lib/definitions/enums/spells/SpellMetaField";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

const replace = vi.fn();
let searchParams = new URLSearchParams();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/dashboard/dnd5e/spells",
  useSearchParams: () => searchParams,
}));

import SelectButtonery from "./SelectButtonery";

describe("SelectButtonery", () => {
  it("renders an 'all' button plus one per option by default", () => {
    searchParams = new URLSearchParams();
    render(<SelectButtonery fieldKey={SpellMetaField.classes} />);

    expect(
      screen.getByRole("button", { name: "common.filters.all" })
    ).toBeInTheDocument();
    // classes.ts declares several classes; spot-check one rather than every
    // label, which would just restate the config file.
    expect(
      screen.getByRole("button", { name: "spells.classes.bard" })
    ).toBeInTheDocument();
  });

  it("omits the 'all' button when isAllButtonOmitted is set", () => {
    searchParams = new URLSearchParams();
    render(
      <SelectButtonery fieldKey={SpellMetaField.classes} isAllButtonOmitted />
    );

    expect(
      screen.queryByRole("button", { name: "common.filters.all" })
    ).not.toBeInTheDocument();
  });

  it("clicking an option filters by its value via the URL", () => {
    searchParams = new URLSearchParams();
    render(<SelectButtonery fieldKey={SpellMetaField.classes} />);

    fireEvent.click(
      screen.getByRole("button", { name: "spells.classes.bard" })
    );

    expect(replace).toHaveBeenCalledWith(
      "/dashboard/dnd5e/spells?classes=0&page=1"
    );
  });

  it("clicking 'all' clears the filter", () => {
    searchParams = new URLSearchParams({ classes: "0" });
    render(<SelectButtonery fieldKey={SpellMetaField.classes} />);

    fireEvent.click(screen.getByRole("button", { name: "common.filters.all" }));

    expect(replace).toHaveBeenCalledWith("/dashboard/dnd5e/spells?");
  });

  // TD-134: chips only ever showed selection as a background colour.
  it("marks the active chip aria-pressed=true and every other chip false", () => {
    searchParams = new URLSearchParams({ classes: "0" });
    render(<SelectButtonery fieldKey={SpellMetaField.classes} />);

    expect(
      screen.getByRole("button", { name: "spells.classes.bard" })
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: "common.filters.all" })
    ).toHaveAttribute("aria-pressed", "false");
  });

  // SPEC-037 §5.4: a long group (a spell's ten levels) is a select, not chips.
  it("renders a field with more than MAX_CHIP_OPTIONS options as a select", () => {
    searchParams = new URLSearchParams({ level: "3" });
    render(<SelectButtonery fieldKey={SpellMetaField.level} />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    const select = screen.getByRole("combobox", {
      name: "spells.fields.level.label",
    });
    expect(select).toHaveValue("3");

    fireEvent.change(select, { target: { value: "-1" } });
    expect(replace).toHaveBeenCalledWith("/dashboard/dnd5e/spells?");
  });

  it("names the chip group after the field's label", () => {
    searchParams = new URLSearchParams();
    render(<SelectButtonery fieldKey={SpellMetaField.classes} />);

    expect(
      screen.getByRole("group", { name: "spells.fields.classes.label" })
    ).toBeInTheDocument();
  });
});
