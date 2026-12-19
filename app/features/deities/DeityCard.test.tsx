import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import Deity from "@/app/lib/definitions/interfaces/deities/Deity";
import DeityRank from "@/app/lib/definitions/enums/deities/DeityRank";
import Holidays from "@/app/lib/definitions/enums/deities/Holidays";
import TarotMeaning from "@/app/lib/definitions/enums/tarot/TarotMeaning";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock("@/app/lib/hooks/useGameSystem", () => ({ default: () => "dnd5e" }));

vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

// Has its own suite (SPEC-008 T5, SPEC-007 T3) — stubbed here so this file
// stays about DeityCard's own rendering, not the assignment modal's flow.
vi.mock(
  "@/app/features/geography/AssignLocationButton",
  () =>
    ({
      default: (props: { currentLocationLabel: string }) => (
        <button type="button" data-testid="assign-location-trigger">
          {props.currentLocationLabel}
        </button>
      ),
    }) as never
);

import magicColors from "@/app/lib/config/deity/magicColors";
import DeityCard from "./DeityCard";

const item: Deity = {
  id: 7,
  name: "Helios",
  deityTitle: "Il Sole",
  deityType: 1,
  deityRank: DeityRank.Divinità,
  tarotCard: 1,
  celestialBody: 1,
  element: 1,
  class: 1,
  holidays: "" as Holidays,
  color: 1,
  tradition: 1,
  alignment: 1,
  alignmentDomain: 1,
  meaning: "" as TarotMeaning,
};

describe("DeityCard", () => {
  it("shows the place and the plane above it, both derived from one pin", () => {
    render(
      <DeityCard
        cardItem={item}
        placement={{
          place: "Paradiso",
          plane: "Cieli",
          zoneId: 3,
          poiId: null,
        }}
      />
    );
    fireEvent.click(screen.getByRole("button"));

    expect(screen.getByText("Paradiso, Cieli")).toBeInTheDocument();
  });

  it("shows the place alone when no plane sits above it", () => {
    render(
      <DeityCard
        cardItem={item}
        placement={{ place: "Paradiso", plane: null, zoneId: 3, poiId: null }}
      />
    );
    fireEvent.click(screen.getByRole("button"));

    // Not "Paradiso, " — the separator belongs between two values, and a
    // trailing comma is what naive string concatenation would produce.
    expect(screen.getByText("Paradiso")).toBeInTheDocument();
  });

  it("shows 'Sconosciuta' rather than nothing for a deity nobody has pinned yet (SPEC-007 T3)", () => {
    render(<DeityCard cardItem={item} />);
    fireEvent.click(screen.getByRole("button"));

    expect(screen.getByTestId("assign-location-trigger")).toHaveTextContent(
      "common.location.unknown"
    );
  });

  it("puts the magic colour on the portrait and a dot, not on the card's frame (SPEC-038 T3)", () => {
    render(<DeityCard cardItem={item} />);

    // color 1 is "blu" in `magicColors`.
    const blue = magicColors.find((magic) => magic.value === 1)!.colorClass;
    expect(screen.getByTestId("deity-portrait")).toHaveClass(blue);
    expect(screen.getByTestId("deity-magic-dot")).toHaveClass(blue);
    const row = screen.getByTestId("library-row");
    expect(row).toHaveClass("border-rule");
    expect(row).not.toHaveClass("border-8");
    expect(row).not.toHaveClass(blue);
  });

  it("rotates the chevron icon in a square box, not the wrapper itself (TD-90)", () => {
    render(<DeityCard cardItem={item} />);

    const toggleButton = screen.getByRole("button");
    expect(toggleButton).toHaveClass("group");

    const icon = toggleButton.querySelector("svg");
    const box = icon?.parentElement;

    // The box is square and centred, not the old bare `w-[40px]` that took
    // its height from the icon and pivoted off-centre.
    expect(box).toHaveClass(
      "flex",
      "size-10",
      "items-center",
      "justify-center"
    );
    expect(box).not.toHaveClass("w-[40px]");
    expect(box).not.toHaveClass("group-data-open:rotate-180");

    // The rotation (and the transition) belongs on the icon, not the box.
    expect(icon).toHaveClass(
      "group-data-open:rotate-180",
      "transition-transform"
    );
  });

  // SPEC-026: the shortcut from the card to the place itself.
  it("links the residence to its place on the map", () => {
    render(
      <DeityCard
        cardItem={item}
        placement={{
          place: "Paradiso",
          plane: "Cieli",
          zoneId: 3,
          poiId: null,
        }}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /Helios/ }));

    expect(
      screen.getByRole("link", { name: "common.location.openOnMap" })
    ).toHaveAttribute("href", "/dashboard/dnd5e/geography?place=3");
  });

  it("offers no map link for a deity nobody has placed", () => {
    render(<DeityCard cardItem={item} />);
    fireEvent.click(screen.getByRole("button", { name: /Helios/ }));

    expect(
      screen.queryByRole("link", { name: "common.location.openOnMap" })
    ).toBeNull();
  });
});
