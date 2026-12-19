import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { push, refresh } = vi.hoisted(() => ({
  push: vi.fn(),
  refresh: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh }),
}));

// Never actually called (the modal itself is stubbed below), but statically
// imported by AssignLocationButton for its ASSIGN_ACTIONS map — real ones
// pull in `@/auth`, which isn't set up for this suite.
vi.mock("@/app/lib/data/npc/assignLocation", () => ({ default: vi.fn() }));
vi.mock("@/app/lib/data/deities/assignLocation", () => ({
  default: vi.fn(),
}));

vi.mock("@/app/features/geography/AssignLocationModal", () => ({
  default: ({
    isOpen,
    currentLocationLabel,
    onAssigned,
  }: {
    isOpen: boolean;
    currentLocationLabel: string;
    onAssigned?: () => void;
  }) =>
    isOpen ? (
      <div>
        modal:{currentLocationLabel}
        <button type="button" onClick={() => onAssigned?.()}>
          simulate-assign
        </button>
      </div>
    ) : null,
}));

import AssignLocationButton from "./AssignLocationButton";
import { ReadOnlyViewProvider } from "@/app/features/app-shell/ReadOnlyView";
import PageType from "@/app/lib/definitions/types/PageType";

describe("AssignLocationButton", () => {
  it("does not render the modal before the button is clicked", () => {
    render(
      <AssignLocationButton
        pageType={PageType.Npc}
        entityId={1}
        currentZoneId={null}
        currentPoiId={null}
        currentLocationLabel="Sconosciuta"
      />
    );

    expect(screen.queryByText(/modal:/)).not.toBeInTheDocument();
  });

  it("opens the modal with the entity's current location", () => {
    render(
      <AssignLocationButton
        pageType={PageType.Deity}
        entityId={7}
        currentZoneId={5}
        currentPoiId={null}
        currentLocationLabel="Skreebars"
      />
    );

    fireEvent.click(screen.getByText("assignLocation"));

    expect(screen.getByText("modal:Skreebars")).toBeInTheDocument();
  });

  it("refreshes the page once a location is assigned", () => {
    render(
      <AssignLocationButton
        pageType={PageType.Npc}
        entityId={1}
        currentZoneId={null}
        currentPoiId={null}
        currentLocationLabel="Sconosciuta"
      />
    );

    fireEvent.click(screen.getByText("assignLocation"));
    fireEvent.click(screen.getByText("simulate-assign"));

    expect(refresh).toHaveBeenCalled();
  });
});

describe("AssignLocationButton — text variant (SPEC-007 T3)", () => {
  it("renders the current location label as the trigger, not the button copy", () => {
    render(
      <AssignLocationButton
        pageType={PageType.Npc}
        entityId={1}
        currentZoneId={null}
        currentPoiId={null}
        currentLocationLabel="Sconosciuta"
        variant="text"
      />
    );

    expect(screen.getByText("Sconosciuta")).toBeInTheDocument();
    expect(screen.queryByText("assignLocation")).not.toBeInTheDocument();
  });

  it("opens the same modal, with the same current location, on click", () => {
    render(
      <AssignLocationButton
        pageType={PageType.Deity}
        entityId={7}
        currentZoneId={5}
        currentPoiId={null}
        currentLocationLabel="Skreebars"
        variant="text"
      />
    );

    fireEvent.click(screen.getByText("Skreebars"));

    expect(screen.getByText("modal:Skreebars")).toBeInTheDocument();
  });
});

// SPEC-022 T8b: a player reads the location on a card; assigning is the
// DM's.
describe("AssignLocationButton — read-only view", () => {
  it("shows the text variant's label as plain text, with no way to assign", () => {
    render(
      <ReadOnlyViewProvider readOnly>
        <AssignLocationButton
          pageType={PageType.Npc}
          entityId={1}
          currentZoneId={4}
          currentPoiId={null}
          currentLocationLabel="Skreebars"
          variant="text"
        />
      </ReadOnlyViewProvider>
    );

    expect(screen.getByText("Skreebars")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("renders nothing for the button variant", () => {
    const { container } = render(
      <ReadOnlyViewProvider readOnly>
        <AssignLocationButton
          pageType={PageType.Npc}
          entityId={1}
          currentZoneId={null}
          currentPoiId={null}
          currentLocationLabel="—"
        />
      </ReadOnlyViewProvider>
    );

    expect(container).toBeEmptyDOMElement();
  });
});
