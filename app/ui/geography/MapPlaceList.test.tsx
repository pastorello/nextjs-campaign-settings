import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import MapPlaceList from "./MapPlaceList";

const places = [
  { key: "place-1", title: "Valleferro", kindLabel: "Area" },
  { key: "landmark-a", title: "Locanda del Corvo", kindLabel: "Alloggio" },
];

describe("MapPlaceList (SPEC-038 T6)", () => {
  it("lists the places and hands back the chosen one's key", () => {
    const onChoose = vi.fn();
    render(
      <MapPlaceList
        places={places}
        unplaced={[]}
        selectedKey={null}
        onChoose={onChoose}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Locanda del Corvo/ }));
    expect(onChoose).toHaveBeenCalledWith("landmark-a");
  });

  it("narrows the list to the filter, ignoring case", () => {
    render(
      <MapPlaceList
        places={places}
        unplaced={[]}
        selectedKey={null}
        onChoose={vi.fn()}
      />
    );

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "VALLE" },
    });
    const list = screen.getByTestId("map-place-list");
    expect(within(list).getByText("Valleferro")).toBeInTheDocument();
    expect(within(list).queryByText("Locanda del Corvo")).toBeNull();
  });

  it("says so when the filter matches nothing", () => {
    render(
      <MapPlaceList
        places={places}
        unplaced={[]}
        selectedKey={null}
        onChoose={vi.fn()}
      />
    );

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "zzz" },
    });
    expect(screen.getByText("noMatches")).toBeInTheDocument();
  });

  it("marks the selected place", () => {
    render(
      <MapPlaceList
        places={places}
        unplaced={[]}
        selectedKey="place-1"
        onChoose={vi.fn()}
      />
    );

    expect(screen.getByRole("button", { name: /Valleferro/ })).toHaveAttribute(
      "aria-current",
      "true"
    );
  });

  it("lists the unplaced ones under their own heading", () => {
    render(
      <MapPlaceList
        places={places}
        unplaced={["Torre perduta"]}
        selectedKey={null}
        onChoose={vi.fn()}
      />
    );

    const section = screen.getByRole("region", {
      name: "unplaced",
    });
    expect(within(section).getByText("Torre perduta")).toBeInTheDocument();
  });
});
