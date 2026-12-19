import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import NpcItem from "@/app/lib/definitions/interfaces/npc/NpcItem";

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
// stays about NpcCard's own rendering, not the assignment modal's flow.
vi.mock(
  "@/app/features/geography/AssignLocationButton",
  () =>
    ({
      default: (props: {
        currentLocationLabel: string;
        currentZoneId: number | null;
        currentPoiId: number | null;
      }) => (
        <button
          type="button"
          data-testid="assign-location-trigger"
          data-zone-id={props.currentZoneId ?? undefined}
          data-poi-id={props.currentPoiId ?? undefined}
        >
          {props.currentLocationLabel}
        </button>
      ),
    }) as never
);

import NpcCard from "./NpcCard";

const item: NpcItem = {
  id: 1,
  name: "Elminster",
  description: "<p>A meddling wizard.</p>",
  title: "The Sage of Shadowdale",
  alignment: 1,
  alignmentDomain: 1,
  position: "Advisor",
  faction: 1,
  appearance: "An old man in grey robes",
  personality: "Wise and mischievous",
  motivations: "Protect the Realms",
  secrets: "",
};

describe("NpcCard", () => {
  it("shows name, title and position collapsed", () => {
    render(<NpcCard cardItem={item} />);

    expect(screen.getByText("Elminster")).toBeInTheDocument();
    // One subtitle line under the name (SPEC-038 T3).
    expect(
      screen.getByText("The Sage of Shadowdale · Advisor")
    ).toBeInTheDocument();
  });

  it("shows the tree-derived place, and the ids the modal needs to reassign it", () => {
    render(
      <NpcCard
        cardItem={item}
        placement={{
          place: "Skreebars",
          plane: "Terra",
          zoneId: 6,
          poiId: null,
        }}
      />
    );

    const trigger = screen.getByTestId("assign-location-trigger");
    expect(trigger).toHaveTextContent("Skreebars");
    expect(trigger).toHaveAttribute("data-zone-id", "6");
  });

  it("shows 'Sconosciuta' rather than nothing for an NPC nobody has pinned yet (SPEC-007 T3)", () => {
    render(<NpcCard cardItem={item} />);

    expect(screen.getByTestId("assign-location-trigger")).toHaveTextContent(
      "common.location.unknown"
    );
  });

  it("reveals personality and the description panel on expand", () => {
    render(<NpcCard cardItem={item} />);

    expect(screen.queryByText("Wise and mischievous")).not.toBeInTheDocument();

    fireEvent.click(screen.getByText("Elminster"));

    expect(screen.getByText("Wise and mischievous")).toBeInTheDocument();
    expect(screen.getByText("A meddling wizard.")).toBeInTheDocument();
  });

  it("marks the chevron button as a `group` and rotates the icon in a square box (TD-89, TD-90)", () => {
    render(<NpcCard cardItem={item} />);

    // The chevron lives in its own DisclosureButton, separate from the one
    // wrapping the name/title/position (SPEC-006 T8) — found by the
    // aria-label rather than role, since the card has several buttons.
    const toggleButton = screen.getByLabelText("common.card.toggleDetails");

    // TD-89: a `group-data-open:*` variant on a descendant only matches
    // when this button itself carries `group` — it did not before the fix.
    expect(toggleButton).toHaveClass("group");

    // TD-90: the box is square and centred, not a bare `w-[40px]` that
    // takes its height from the icon.
    expect(toggleButton).toHaveClass(
      "flex",
      "size-10",
      "items-center",
      "justify-center"
    );
    expect(toggleButton).not.toHaveClass("w-[40px]");

    // The rotation (and the transition) belongs on the icon, not the button.
    const icon = toggleButton.querySelector("svg");
    expect(icon).toHaveClass(
      "group-data-open:rotate-180",
      "transition-transform"
    );
    expect(toggleButton).not.toHaveClass("group-data-open:rotate-180");
  });

  // SPEC-026: the shortcut from the card to the place itself — for an NPC at
  // a landmark, the landmark's zone, the map the landmark is on.
  it("links the location to its place on the map", () => {
    render(
      <NpcCard
        cardItem={item}
        placement={{ place: "Taverna", plane: null, zoneId: 5, poiId: 9 }}
      />
    );

    expect(
      screen.getByRole("link", { name: "common.location.openOnMap" })
    ).toHaveAttribute("href", "/dashboard/dnd5e/geography?place=5");
  });

  it("offers no map link for an NPC nobody has placed", () => {
    render(<NpcCard cardItem={item} />);

    expect(
      screen.queryByRole("link", { name: "common.location.openOnMap" })
    ).toBeNull();
  });
});
