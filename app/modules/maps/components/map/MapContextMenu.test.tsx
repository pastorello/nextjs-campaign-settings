import { render, screen, fireEvent, act } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

import { MapContextMenu, getNextMenuIndex } from "./MapContextMenu";
import type { ContextMenuPosition } from "@/app/modules/maps/hooks/useMapContextMenu";

const position: ContextMenuPosition = {
  x: 10,
  y: 20,
  latlng: { lat: 12.3456, lng: 65.4321 },
};

function renderMenu(
  overrides: Partial<Parameters<typeof MapContextMenu>[0]> = {}
) {
  const onClose = vi.fn();
  const onAddMarker = vi.fn();
  const onStartMeasurement = vi.fn();
  const onAddPOI = vi.fn();

  const element = (isOpen: boolean) => (
    <MapContextMenu
      isOpen={isOpen}
      position={position}
      onClose={onClose}
      onAddMarker={onAddMarker}
      onStartMeasurement={onStartMeasurement}
      onAddPOI={onAddPOI}
      {...overrides}
    />
  );
  const utils = render(element(true));

  return {
    ...utils,
    onClose,
    onAddMarker,
    onStartMeasurement,
    onAddPOI,
    // `MapContextMenu` itself stays mounted between right-clicks — `isOpen`
    // only gates what it renders — so a test about what survives a close
    // has to close it this way rather than by unmounting the whole thing.
    setOpen: (isOpen: boolean) => utils.rerender(element(isOpen)),
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("MapContextMenu", () => {
  it("renders nothing when closed or without a position", () => {
    const { container } = render(
      <MapContextMenu
        isOpen={false}
        position={position}
        onClose={vi.fn()}
        onAddMarker={vi.fn()}
        onStartMeasurement={vi.fn()}
      />
    );
    expect(container).toBeEmptyDOMElement();

    const { container: container2 } = render(
      <MapContextMenu
        isOpen
        position={null}
        onClose={vi.fn()}
        onAddMarker={vi.fn()}
        onStartMeasurement={vi.fn()}
      />
    );
    expect(container2).toBeEmptyDOMElement();
  });

  it("shows Add Marker and Measure, but not Add Place without onAddPOI", () => {
    render(
      <MapContextMenu
        isOpen
        position={position}
        onClose={vi.fn()}
        onAddMarker={vi.fn()}
        onStartMeasurement={vi.fn()}
      />
    );

    expect(screen.getByText("Add Marker")).toBeInTheDocument();
    expect(screen.getByText("Measure")).toBeInTheDocument();
    expect(screen.queryByText("Add Place")).not.toBeInTheDocument();
  });

  it("never shows Copy Coordinates — the entry is gone (TD-96)", () => {
    renderMenu();
    expect(screen.queryByText("Copy Coordinates")).not.toBeInTheDocument();
    expect(screen.queryByText("Copia coordinate")).not.toBeInTheDocument();
  });

  it("shows Add Place when onAddPOI is provided", () => {
    renderMenu();
    expect(screen.getByText("Add Place")).toBeInTheDocument();
  });

  it("hides Add Place when hideAddPlace is true, even with onAddPOI provided (SPEC-009 T4)", () => {
    renderMenu({ hideAddPlace: true });
    expect(screen.queryByText("Add Place")).not.toBeInTheDocument();
    // Unaffected entries stay.
    expect(screen.getByText("Add Marker")).toBeInTheDocument();
    expect(screen.getByText("Measure")).toBeInTheDocument();
  });

  it("calls onAddMarker with the clicked coordinates, then closes", () => {
    const { onAddMarker, onClose } = renderMenu();

    fireEvent.click(screen.getByText("Add Marker"));

    expect(onAddMarker).toHaveBeenCalledWith(12.3456, 65.4321);
    expect(onClose).toHaveBeenCalled();
  });

  it("calls onStartMeasurement, then closes", () => {
    const { onStartMeasurement, onClose } = renderMenu();

    fireEvent.click(screen.getByText("Measure"));

    expect(onStartMeasurement).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it("calls onAddPOI with the clicked coordinates, then closes", () => {
    const { onAddPOI, onClose } = renderMenu();

    fireEvent.click(screen.getByText("Add Place"));

    expect(onAddPOI).toHaveBeenCalledWith(12.3456, 65.4321);
    expect(onClose).toHaveBeenCalled();
  });

  it("does not show Add sub-map or Attach entity without their handlers (usability fix, 2026-08-17)", () => {
    renderMenu();
    expect(screen.queryByText("Add sub-map")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Attach an existing entity")
    ).not.toBeInTheDocument();
  });

  it("shows Add sub-map when onAddSubMap is provided", () => {
    renderMenu({ onAddSubMap: vi.fn() });
    expect(screen.getByText("Add sub-map")).toBeInTheDocument();
  });

  it("hides Add sub-map inside an existing area, the same containment rule as Add Place", () => {
    renderMenu({ onAddSubMap: vi.fn(), hideAddPlace: true });
    expect(screen.queryByText("Add sub-map")).not.toBeInTheDocument();
  });

  it("calls onAddSubMap then closes when Add sub-map is clicked", () => {
    const onAddSubMap = vi.fn();
    const { onClose } = renderMenu({ onAddSubMap });

    fireEvent.click(screen.getByText("Add sub-map"));

    expect(onAddSubMap).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  // SPEC-016 T8 removed the "Collega un personaggio esistente" entry from
  // this menu (TD-96) — attaching is now an action inside the clicked
  // place's own popover, where the DM can see what is already there. The
  // regression guard is below rather than the two tests that used to
  // exercise the entry.
  it("no longer offers an attach-entity entry (SPEC-016 T8, TD-96)", () => {
    renderMenu();

    expect(
      screen.queryByText("Attach an existing entity")
    ).not.toBeInTheDocument();
  });

  // TD-104 (the DM, 2026-08-30) — the menu had an "Edit Area" entry, shown
  // over an area, that armed SPEC-009 T5's redraw. It is gone: `PlacePopover`
  // reaches the same gesture from the place itself. `onEditArea`,
  // `showEditArea` and `editAreaLabel` are no longer props, so the compiler
  // stops one coming back by accident; this asserts the rendered menu, since
  // nothing over an area should offer it any more.
  it("offers no area-editing entry, over an area or otherwise (TD-104)", () => {
    renderMenu({ hideAddPlace: true });

    expect(screen.queryByText("Edit Area")).not.toBeInTheDocument();
    expect(screen.queryByText("Modifica area")).not.toBeInTheDocument();
  });

  it("renders translated copy for the always-shown items when provided, in place of the English defaults", () => {
    renderMenu({
      addMarkerLabel: "Aggiungi marker",
      addMarkerSublabel: "Posiziona un marker qui",
      measureLabel: "Misura",
      measureSublabel: "Avvia la misurazione della distanza",
      addPlaceLabel: "Aggiungi luogo",
      addPlaceSublabel: "Crea un luogo qui",
      ariaLabel: "Menu contestuale della mappa",
    });

    expect(screen.getByText("Aggiungi marker")).toBeInTheDocument();
    expect(screen.getByText("Posiziona un marker qui")).toBeInTheDocument();
    expect(screen.getByText("Misura")).toBeInTheDocument();
    expect(
      screen.getByText("Avvia la misurazione della distanza")
    ).toBeInTheDocument();
    expect(screen.getByText("Aggiungi luogo")).toBeInTheDocument();
    expect(screen.getByText("Crea un luogo qui")).toBeInTheDocument();
    expect(
      screen.getByRole("group", { name: "Menu contestuale della mappa" })
    ).toBeInTheDocument();
    expect(screen.queryByText("Add Marker")).not.toBeInTheDocument();
    expect(screen.queryByText("Measure")).not.toBeInTheDocument();
    expect(screen.queryByText("Add Place")).not.toBeInTheDocument();
  });

  it("falls back to the English defaults when no translated copy is provided", () => {
    renderMenu();

    expect(
      screen.getByRole("group", { name: "Map context menu" })
    ).toBeInTheDocument();
  });

  it("closes on outside click but not on a click inside the menu", async () => {
    const { onClose } = renderMenu();

    // The outside-click listener attaches after a 0ms timeout (to avoid
    // closing from the same contextmenu event that opened it) — let it run.
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));

    fireEvent.mouseDown(screen.getByText("Add Marker"));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.mouseDown(document.body);
    expect(onClose).toHaveBeenCalled();
  });
});

describe("MapContextMenu — Posiziona luogo (TD-85)", () => {
  // The caller splits the pool, since it is the only one that knows which
  // map is in view (SPEC-017 T9). Keys, not ids: `zone` and `poi` numbering
  // is independent (TD-102).
  const unplacedHere = [{ key: "zone:5", title: "Kingdom of Kang" }];
  const unplacedElsewhere = [
    { key: "zone:6", title: "Skreebars", sublabel: "da «Regno di Kang»" },
  ];

  it("does not show the entry without onPositionPlace", () => {
    renderMenu();
    expect(screen.queryByText("Position a place")).not.toBeInTheDocument();
  });

  it("shows the entry, translated, when onPositionPlace is provided", () => {
    renderMenu({
      onPositionPlace: vi.fn(),
      unplacedHere,
      unplacedElsewhere,
      positionPlaceLabel: "Posiziona luogo",
    });
    expect(screen.getByText("Posiziona luogo")).toBeInTheDocument();
  });

  it("hides the entry inside an existing area, the same containment rule as Add Place", () => {
    renderMenu({
      onPositionPlace: vi.fn(),
      unplacedHere,
      unplacedElsewhere,
      hideAddPlace: true,
    });
    expect(screen.queryByText("Position a place")).not.toBeInTheDocument();
  });

  it("is disabled when there is nothing here to place, so it stays visible rather than vanishing", () => {
    renderMenu({
      onPositionPlace: vi.fn(),
      unplacedHere: [],
      unplacedElsewhere: [],
    });

    const trigger = screen.getByText("Position a place").closest("button")!;
    expect(trigger).toBeDisabled();
  });

  // TD-103 — the entry used to be disabled on a *tree-wide* count while the
  // dropdown was filled from this per-place list. Every test above paired
  // the two in step, which is exactly why the split never showed: an empty
  // list with a non-zero count is the state a DM hits on any map whose own
  // children are all placed, and it rendered an enabled entry that opened
  // nothing.
  it("is disabled when the tree has unplaced places but this map has none of them", () => {
    renderMenu({
      onPositionPlace: vi.fn(),
      unplacedHere: [],
      unplacedElsewhere: [],
      positionPlaceSublabel: "41 luoghi non ancora posizionati",
    });

    const trigger = screen.getByText("Position a place").closest("button")!;
    expect(trigger).toBeDisabled();
    // The awareness number still renders — it is information about the
    // campaign, not a claim that any of it is reachable from here.
    expect(
      screen.getByText("41 luoghi non ancora posizionati")
    ).toBeInTheDocument();
  });

  it("is enabled when this map has something to place", () => {
    renderMenu({
      onPositionPlace: vi.fn(),
      unplacedHere,
      unplacedElsewhere,
    });

    const trigger = screen.getByText("Position a place").closest("button")!;
    expect(trigger).not.toBeDisabled();
  });

  it("shows the count as the entry's sublabel when given", () => {
    renderMenu({
      onPositionPlace: vi.fn(),
      unplacedHere,
      unplacedElsewhere,
      positionPlaceSublabel: "2 luoghi non ancora posizionati",
    });
    expect(
      screen.getByText("2 luoghi non ancora posizionati")
    ).toBeInTheDocument();
  });

  it("expands a dropdown of the unplaced places when clicked", () => {
    renderMenu({
      onPositionPlace: vi.fn(),
      unplacedHere,
      unplacedElsewhere,
    });

    expect(screen.queryByText("Kingdom of Kang")).not.toBeInTheDocument();

    fireEvent.click(screen.getByText("Position a place"));

    expect(screen.getByText("Kingdom of Kang")).toBeInTheDocument();
    expect(screen.getByText("Skreebars")).toBeInTheDocument();
  });

  it("does nothing when the disabled entry is clicked — no dropdown opens", () => {
    renderMenu({
      onPositionPlace: vi.fn(),
      unplacedHere: [],
      unplacedElsewhere: [],
    });

    fireEvent.click(screen.getByText("Position a place"));

    expect(screen.queryByText("Kingdom of Kang")).not.toBeInTheDocument();
  });

  it("names the map a place comes from, but only for the ones that would move", () => {
    renderMenu({ onPositionPlace: vi.fn(), unplacedHere, unplacedElsewhere });
    fireEvent.click(screen.getByText("Position a place"));

    // Picking "Skreebars" re-parents it; picking "Kingdom of Kang" does
    // not, and a provenance line on a local child would be noise.
    expect(screen.getByText("da «Regno di Kang»")).toBeInTheDocument();
    expect(screen.queryByText("da «Terra»")).not.toBeInTheDocument();
  });

  it("groups the two halves only when both have rows", () => {
    renderMenu({
      onPositionPlace: vi.fn(),
      unplacedHere,
      unplacedElsewhere,
      positionPlaceHereLabel: "Su questa mappa",
      positionPlaceElsewhereLabel: "Da altre mappe",
    });
    fireEvent.click(screen.getByText("Position a place"));

    expect(screen.getByText("Su questa mappa")).toBeInTheDocument();
    expect(screen.getByText("Da altre mappe")).toBeInTheDocument();
  });

  it("drops the headings when only one half has rows — the rows already say it", () => {
    renderMenu({
      onPositionPlace: vi.fn(),
      unplacedHere,
      unplacedElsewhere: [],
      positionPlaceHereLabel: "Su questa mappa",
      positionPlaceElsewhereLabel: "Da altre mappe",
    });
    fireEvent.click(screen.getByText("Position a place"));

    expect(screen.getByText("Kingdom of Kang")).toBeInTheDocument();
    expect(screen.queryByText("Su questa mappa")).not.toBeInTheDocument();
  });

  it("filters both halves by title, case-insensitively", () => {
    renderMenu({
      onPositionPlace: vi.fn(),
      unplacedHere,
      unplacedElsewhere,
      positionPlaceFilterPlaceholder: "Filtra per nome",
    });
    fireEvent.click(screen.getByText("Position a place"));

    fireEvent.change(screen.getByLabelText("Filtra per nome"), {
      target: { value: "skree" },
    });

    expect(screen.getByText("Skreebars")).toBeInTheDocument();
    expect(screen.queryByText("Kingdom of Kang")).not.toBeInTheDocument();
  });

  it("says so when the filter matches nothing, rather than showing an empty box", () => {
    renderMenu({
      onPositionPlace: vi.fn(),
      unplacedHere,
      unplacedElsewhere,
      positionPlaceFilterPlaceholder: "Filtra per nome",
      positionPlaceNoMatchesLabel: "Nessun luogo corrisponde.",
    });
    fireEvent.click(screen.getByText("Position a place"));

    fireEvent.change(screen.getByLabelText("Filtra per nome"), {
      target: { value: "zzz" },
    });

    expect(screen.getByText("Nessun luogo corrisponde.")).toBeInTheDocument();
  });

  // SPEC-026: the place the DM filtered for may not exist yet. Choosing a
  // place here means placing it where the menu opened, so the offer is
  // "Aggiungi luogo" at that point with the typed name — one write, not a
  // creation followed by a placement.
  describe("offering to add the place the filter did not find (SPEC-026)", () => {
    const openWithFilter = (value: string, withCaller = true) => {
      const onAddPlaceNamed = vi.fn();
      const utils = renderMenu({
        onPositionPlace: vi.fn(),
        ...(withCaller && { onAddPlaceNamed }),
        positionPlaceCreateLabel: (title: string) => `Aggiungi «${title}» qui`,
        unplacedHere,
        unplacedElsewhere,
        positionPlaceFilterPlaceholder: "Filtra per nome",
      });
      fireEvent.click(screen.getByText("Position a place"));
      fireEvent.change(screen.getByLabelText("Filtra per nome"), {
        target: { value },
      });
      return { ...utils, onAddPlaceNamed };
    };

    it("offers to add the typed name here when nothing matches", () => {
      const { onAddPlaceNamed, onClose } = openWithFilter("  Taverna  ");

      fireEvent.click(screen.getByText("Aggiungi «Taverna» qui"));

      expect(onAddPlaceNamed).toHaveBeenCalledWith("Taverna", 12.3456, 65.4321);
      expect(onClose).toHaveBeenCalled();
    });

    it("offers nothing while a place still matches", () => {
      openWithFilter("skree");

      expect(screen.queryByText(/^Aggiungi «/)).toBeNull();
    });

    it("offers nothing without a caller to hand the name to", () => {
      openWithFilter("Taverna", false);

      expect(screen.queryByText(/^Aggiungi «/)).toBeNull();
    });
  });

  it("forgets the filter when the menu closes, so the next right-click starts clean", () => {
    const { setOpen } = renderMenu({
      onPositionPlace: vi.fn(),
      unplacedHere,
      unplacedElsewhere,
      positionPlaceFilterPlaceholder: "Filtra per nome",
    });
    fireEvent.click(screen.getByText("Position a place"));
    fireEvent.change(screen.getByLabelText("Filtra per nome"), {
      target: { value: "skree" },
    });

    // Closing unmounts the picker (it is a child of a menu that renders
    // `null` while closed), which is what makes it come back clean — no
    // effect resets anything.
    setOpen(false);
    setOpen(true);

    fireEvent.click(screen.getByText("Position a place"));
    expect(screen.getByText("Kingdom of Kang")).toBeInTheDocument();
  });

  it("positions the picked place at the point the menu was opened over, then closes", () => {
    const onPositionPlace = vi.fn();
    const { onClose } = renderMenu({
      onPositionPlace,
      unplacedHere,
      unplacedElsewhere,
    });

    fireEvent.click(screen.getByText("Position a place"));
    fireEvent.click(screen.getByText("Kingdom of Kang"));

    expect(onPositionPlace).toHaveBeenCalledWith("zone:5", 12.3456, 65.4321);
    expect(onClose).toHaveBeenCalled();
  });
});

describe("getNextMenuIndex (TD-133)", () => {
  it.each([
    ["ArrowDown", -1, 0],
    ["ArrowDown", 0, 1],
    ["ArrowDown", 2, 0],
    ["ArrowUp", 0, 2],
    ["ArrowUp", -1, 2],
    ["ArrowUp", 2, 1],
    ["Home", 1, 0],
    ["End", 0, 2],
    ["Tab", 0, null],
  ])("%s from %i of 3 → %s", (key, current, expected) => {
    expect(getNextMenuIndex(key, current, 3)).toBe(expected);
  });
});

describe("MapContextMenu — keyboard (TD-133)", () => {
  it("focuses the first entry on open", () => {
    renderMenu();

    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: /Add Marker/ })
    );
  });

  it("moves between entries with the arrow keys", () => {
    renderMenu();
    const menu = screen.getByRole("group");

    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: /Measure/ })
    );

    fireEvent.keyDown(document.activeElement!, { key: "End" });
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: /Add Place/ })
    );

    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: /Add Marker/ })
    );
    expect(menu).toBeInTheDocument();
  });

  it("gives focus back to where it was when the menu closes", () => {
    const map = document.createElement("div");
    map.tabIndex = 0;
    document.body.appendChild(map);
    map.focus();

    const { setOpen } = renderMenu();
    expect(document.activeElement).not.toBe(map);

    // What Escape does, via `useMapContextMenu`: the parent closes it.
    setOpen(false);

    expect(document.activeElement).toBe(map);
    map.remove();
  });

  it("does not take focus back from something the chosen entry focused", () => {
    const map = document.createElement("div");
    map.tabIndex = 0;
    const panelField = document.createElement("input");
    document.body.append(map, panelField);
    map.focus();

    const { setOpen } = renderMenu();
    panelField.focus();
    setOpen(false);

    expect(document.activeElement).toBe(panelField);
    map.remove();
    panelField.remove();
  });
});
