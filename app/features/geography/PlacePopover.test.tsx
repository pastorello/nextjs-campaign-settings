import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

type MapHandler = () => void;

const mapHandlers: Record<string, MapHandler> = {};
const mapOn = vi.fn((event: string, handler: MapHandler) => {
  mapHandlers[event] = handler;
});
const mapOff = vi.fn();
const latLngToContainerPoint = vi.fn(([lat, lng]: [number, number]) => ({
  x: lat * 2,
  y: lng * 3,
}));
// A single stable object, not a fresh one per call — the real
// `useLeafletMap` returns the same context value across renders unless the
// underlying map instance itself changes. Returning a new object identity
// on every call here made `map` a changing effect dependency, which
// re-triggered the position effect every render and spun forever.
const fakeMap = { latLngToContainerPoint, on: mapOn, off: mapOff };
const useLeafletMap = vi.fn(() => fakeMap);
// The formatted description resolves its record links under the route's
// system (SPEC-019 T5), through a provider that renders next-intl's `Link`.
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useParams: () => ({ system: "dnd5e" }),
}));
const { resolveRecordLinks } = vi.hoisted(() => ({
  resolveRecordLinks: vi.fn(),
}));
vi.mock("@/app/lib/data/richText/resolveRecordLinks", () => ({
  default: resolveRecordLinks,
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("@/app/modules/maps/hooks/useLeafletMap", () => ({
  useLeafletMap: () => useLeafletMap(),
}));

// The list is unit-tested in its own file; here it stands in for itself, so
// this suite stays a test of the popover shell rather than of the entity
// fetch behind it.
const entityListProps = vi.fn();
// SPEC-027 §5.6: its own suite; here, only whether the popover mounts it.
vi.mock("@/app/lib/data/dhCommunities/fetchCommunitiesAtPlace", () => ({
  default: vi.fn(),
}));
vi.mock("@/app/lib/data/dhEnvironments/fetchEnvironmentsAtPlace", () => ({
  default: vi.fn(),
}));
vi.mock("@/app/features/sessionMentions/PlaceSessionMentions", () => ({
  default: ({ zoneId }: { zoneId: number }) => (
    <div data-testid="place-session-mentions">{zoneId}</div>
  ),
}));
vi.mock("@/app/features/geography/PlaceCatalogueList", () => ({
  default: ({ zoneId, page }: { zoneId: number; page: string }) => (
    <div data-testid={`${page}-list`} data-zone-id={zoneId} />
  ),
}));

vi.mock("@/app/features/geography/PlaceEntityList", () => ({
  default: ({
    target,
    refreshKey,
    readOnly,
  }: {
    target: unknown;
    refreshKey?: number;
    readOnly?: boolean;
  }) => {
    entityListProps(target, refreshKey);
    return <div data-testid="entity-list" data-read-only={String(readOnly)} />;
  },
}));

// Same reasoning: the picker/modal flow itself is `AttachEntityButton`'s own
// suite; here it stands in so this suite only exercises how the popover
// wires it (T4, extended with `poiId` in T7).
const attachEntityProps = vi.fn();
vi.mock("@/app/features/geography/AttachEntityButton", () => ({
  default: ({
    zoneId,
    poiId,
    isOpen,
    onAttached,
  }: {
    zoneId: number;
    poiId?: number | null;
    isOpen: boolean;
    onClose: () => void;
    onAttached?: () => void;
  }) => {
    attachEntityProps({ zoneId, poiId: poiId ?? null, isOpen });
    return isOpen ? (
      <button type="button" onClick={() => onAttached?.()}>
        simulate-attach
      </button>
    ) : null;
  },
}));

// Same reasoning again: the two named outcomes, their counts and the
// SPEC-010 mutation are `RemovePlaceDialog`'s own suite; here it stands in
// so this suite only exercises how the popover wires it (T6, SPEC-023).
const removePlaceProps = vi.fn();
vi.mock("@/app/features/geography/RemovePlaceDialog", () => ({
  default: ({
    placeId,
    placeTitle,
    parentTitle,
    isRoot,
    isOpen,
    onUnplace,
    onDeleted,
  }: {
    placeId: number;
    placeTitle: string;
    parentTitle: string;
    isRoot: boolean;
    isOpen: boolean;
    onClose: () => void;
    onDeleted: () => void;
    onUnplace?: () => void;
  }) => {
    removePlaceProps({
      placeId,
      placeTitle,
      parentTitle,
      isRoot,
      isOpen,
      // Whether the popover offered the second outcome at all — the
      // difference between its dialog and the map's own delete-only one.
      offersUnplace: onUnplace !== undefined,
    });
    return isOpen ? (
      <>
        <button type="button" onClick={() => onUnplace?.()}>
          simulate-unplace
        </button>
        <button type="button" onClick={() => onDeleted()}>
          simulate-delete
        </button>
      </>
    ) : null;
  },
}));

// The landmark's own one question (SPEC-023), stood in for the same way.
const removeLandmarkProps = vi.fn();
vi.mock("@/app/features/geography/RemoveLandmarkDialog", () => ({
  default: ({
    landmarkId,
    landmarkTitle,
    parentTitle,
    isOpen,
    onUnplace,
    onDelete,
  }: {
    landmarkId: number;
    landmarkTitle: string;
    parentTitle: string;
    isOpen: boolean;
    onClose: () => void;
    onUnplace: () => void;
    onDelete: () => void;
  }) => {
    removeLandmarkProps({ landmarkId, landmarkTitle, parentTitle, isOpen });
    return isOpen ? (
      <>
        <button type="button" onClick={onUnplace}>
          simulate-landmark-unplace
        </button>
        <button type="button" onClick={onDelete}>
          simulate-landmark-delete
        </button>
      </>
    ) : null;
  },
}));

// SPEC-022 T6b: the reveal dialog reads and writes through Server Actions;
// the popover only opens it with the right place.
const revealDialogProps = vi.fn();
vi.mock("@/app/features/geography/PlaceRevealDialog", () => ({
  default: (props: {
    kind: string;
    placeId: number;
    title: string;
    isOpen: boolean;
  }) => {
    revealDialogProps(props);
    return props.isOpen ? <p>reveal dialog open</p> : null;
  },
}));

import PlacePopover, { type PopoverTarget } from "./PlacePopover";
import type { NavigableChild } from "@/app/modules/maps/hooks/useNavigableChildren";
import type { POI } from "@/app/modules/maps/types/poi";

const place: NavigableChild = {
  id: 7,
  title: "Taverna del Gallo Robin",
  description: "A cozy tavern by the docks.",
  lat: 10,
  lng: 20,
  mapImage: "tavern.png",
  mapBounds: null,
  mapInitialView: null,
  mapInitialZoom: null,
  footprint: null,
  gridColumns: null,
  gridScale: null,
  imageId: null,
  searchAliases: null,
};

/**
 * The landmark row's own database id. Kept distinct from `poi.id` below on
 * purpose (TD-108): the two agree only after a `loadPOIs` round trip, and
 * this fixture used to rely on that agreement — `poi.id` was `"42"`, so a
 * `Number(poi.id)` in the component produced the right answer and the
 * conversion bug stayed invisible here.
 */
const LANDMARK_ROW_ID = 42;

const poi: POI = {
  id: "42",
  title: "Fontana del Corvo",
  description: "A weathered stone fountain.",
  lat: 12,
  lng: 24,
  category: "tourism",
  createdAt: 0,
  updatedAt: 0,
};

const onClose = vi.fn();
const onOpenMap = vi.fn();
const onUnplace = vi.fn();
const onDeleted = vi.fn();
const onEditZone = vi.fn();
const onEditLandmark = vi.fn();
const onUnplaceLandmark = vi.fn();
const onDeleteLandmark = vi.fn();
const parentId = 3;
const parentTitle = "Kang";

function renderPopover(
  target: PopoverTarget = { kind: "zone", place },
  overrideParentId: number = parentId
) {
  return render(
    <PlacePopover
      target={target}
      parentId={overrideParentId}
      parentTitle={parentTitle}
      onClose={onClose}
      onOpenMap={onOpenMap}
      onUnplace={onUnplace}
      onDeleted={onDeleted}
      onEditZone={onEditZone}
      onEditLandmark={onEditLandmark}
      onUnplaceLandmark={onUnplaceLandmark}
      onDeleteLandmark={onDeleteLandmark}
    />
  );
}

function renderKeyboardOpened(returnFocusTo: HTMLElement | null) {
  return render(
    <PlacePopover
      target={{ kind: "zone", place }}
      returnFocusTo={returnFocusTo}
      parentId={parentId}
      parentTitle={parentTitle}
      onClose={onClose}
      onOpenMap={onOpenMap}
      onUnplace={onUnplace}
      onDeleted={onDeleted}
      onEditZone={onEditZone}
      onEditLandmark={onEditLandmark}
      onUnplaceLandmark={onUnplaceLandmark}
      onDeleteLandmark={onDeleteLandmark}
    />
  );
}

function focusedMarker() {
  const marker = document.createElement("div");
  marker.tabIndex = 0;
  document.body.appendChild(marker);
  marker.focus();
  return marker;
}

describe("PlacePopover — keyboard focus (TD-133)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("moves focus to its first action, not the close button, when opened from the keyboard", () => {
    const marker = focusedMarker();

    renderKeyboardOpened(marker);

    const [closeButton, firstAction] = screen.getAllByRole("button");
    expect(document.activeElement).toBe(firstAction);
    expect(document.activeElement).not.toBe(closeButton);
    marker.remove();
  });

  it("gives focus back to the marker on close", () => {
    const marker = focusedMarker();
    const { unmount } = renderKeyboardOpened(marker);
    expect(document.activeElement).not.toBe(marker);

    unmount();

    expect(document.activeElement).toBe(marker);
    marker.remove();
  });

  it("closes on Escape from inside the popover", () => {
    const marker = focusedMarker();
    renderKeyboardOpened(marker);

    fireEvent.keyDown(document.activeElement!, { key: "Escape" });

    expect(onClose).toHaveBeenCalled();
    marker.remove();
  });

  it("leaves focus alone when opened by a click", () => {
    const marker = focusedMarker();

    renderKeyboardOpened(null);

    expect(document.activeElement).toBe(marker);
    marker.remove();
  });

  it("does not take focus back from something an action focused", () => {
    const marker = focusedMarker();
    const panelField = document.createElement("input");
    document.body.appendChild(panelField);
    const { unmount } = renderKeyboardOpened(marker);

    panelField.focus();
    unmount();

    expect(document.activeElement).toBe(panelField);
    marker.remove();
    panelField.remove();
  });
});

// SPEC-027 §5.6: a place's communities; a landmark has none.
describe("PlacePopover — communities (SPEC-027 T3)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists a place's communities and environments, by its id", () => {
    renderPopover({ kind: "zone", place });

    expect(screen.getByTestId("communities-list")).toHaveAttribute(
      "data-zone-id",
      String(place.id)
    );
    // SPEC-028 §5.5.
    expect(screen.getByTestId("environments-list")).toHaveAttribute(
      "data-zone-id",
      String(place.id)
    );
  });

  it("lists none for a landmark", () => {
    renderPopover({ kind: "poi", poi, poiId: LANDMARK_ROW_ID });

    expect(screen.queryByTestId("communities-list")).not.toBeInTheDocument();
    expect(screen.queryByTestId("environments-list")).not.toBeInTheDocument();
  });
});

// SPEC-022 T7: a player's popover reads the place and opens its map; every
// entry that changes the world is the DM's.
describe("PlacePopover — read only (SPEC-022 T7)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  function renderReadOnly(
    target: PopoverTarget,
    returnFocusTo: HTMLElement | null = null
  ) {
    return render(
      <PlacePopover
        target={target}
        returnFocusTo={returnFocusTo}
        readOnly
        parentId={parentId}
        parentTitle={parentTitle}
        onClose={onClose}
        onOpenMap={onOpenMap}
        onUnplace={onUnplace}
        onDeleted={onDeleted}
        onEditZone={onEditZone}
        onEditLandmark={onEditLandmark}
        onUnplaceLandmark={onUnplaceLandmark}
        onDeleteLandmark={onDeleteLandmark}
      />
    );
  }

  it("keeps the entities and the open-map action, and nothing that writes", () => {
    renderReadOnly({ kind: "zone", place });

    expect(screen.getByTestId("entity-list")).toHaveAttribute(
      "data-read-only",
      "true"
    );
    expect(screen.getByRole("button", { name: "openMap" })).toBeEnabled();
    for (const name of ["attach", "editZone", "remove", "reveal"]) {
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    }
  });

  it("offers a landmark nothing to change either", () => {
    renderReadOnly({ kind: "poi", poi, poiId: LANDMARK_ROW_ID });

    for (const name of ["attach", "editLandmark", "remove", "reveal"]) {
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    }
  });

  it("focuses the open-map action when opened from the keyboard", () => {
    const marker = focusedMarker();

    renderReadOnly({ kind: "zone", place }, marker);

    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "openMap" })
    );
    marker.remove();
  });

  it("focuses the close button when the place has no map to open", () => {
    const marker = focusedMarker();

    renderReadOnly(
      { kind: "zone", place: { ...place, mapImage: null } },
      marker
    );

    const [closeButton] = screen.getAllByRole("button");
    expect(document.activeElement).toBe(closeButton);
    marker.remove();
  });
});

function renderZonePopover(overrides: Partial<NavigableChild> = {}) {
  return renderPopover({ kind: "zone", place: { ...place, ...overrides } });
}

function renderLandmarkPopover(
  overrides: Partial<POI> = {},
  poiId: number = LANDMARK_ROW_ID
) {
  return renderPopover({ kind: "poi", poi: { ...poi, ...overrides }, poiId });
}

// The outside-click listener attaches after a 0ms timeout (to avoid closing
// from the same Leaflet click that opened the popover) — let it run.
async function flushOutsideClickTimeout() {
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
}

beforeEach(() => {
  vi.clearAllMocks();
  delete mapHandlers["move"];
  delete mapHandlers["zoom"];
  latLngToContainerPoint.mockImplementation(([lat, lng]: [number, number]) => ({
    x: lat * 2,
    y: lng * 3,
  }));
  useLeafletMap.mockReturnValue(fakeMap);
});

describe("PlacePopover — zone", () => {
  it("renders nothing until the map instance is available", () => {
    useLeafletMap.mockReturnValue(null as never);

    renderZonePopover();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("positions itself at the clicked place's lat/lng, converted to a container point", () => {
    renderZonePopover();

    expect(latLngToContainerPoint).toHaveBeenCalledWith([10, 20]);
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveStyle({ left: "20px", top: "60px" });
  });

  it("shows the place's title and description", () => {
    renderZonePopover();

    expect(screen.getByText("Taverna del Gallo Robin")).toBeInTheDocument();
    expect(screen.getByText("A cozy tavern by the docks.")).toBeInTheDocument();
  });

  it("shows a formatted description with its record links resolved (SPEC-019 T5)", async () => {
    resolveRecordLinks.mockResolvedValue({
      targets: { "npc:4": "Mira" },
      deleted: [],
    });
    const description =
      '<p>Run by <a data-record-domain="npc" data-record-id="4">Mira</a>, ' +
      "<strong>always</strong> open.</p>";
    renderZonePopover({ description });

    expect(await screen.findByRole("link", { name: "Mira" })).toBeVisible();
    expect(screen.getByText("always").tagName).toBe("STRONG");
    expect(resolveRecordLinks).toHaveBeenCalledWith([description], "dnd5e");
  });

  it("omits the description block when the place has none", () => {
    renderZonePopover({ description: null });

    expect(
      screen.queryByText("A cozy tavern by the docks.")
    ).not.toBeInTheDocument();
  });

  it("calls onOpenMap with the place when Apri mappa is clicked and the place has a map", () => {
    renderZonePopover();

    fireEvent.click(screen.getByText("openMap"));

    expect(onOpenMap).toHaveBeenCalledWith(place);
  });

  it("disables Apri mappa with an explanatory label when the place has no map yet", () => {
    renderZonePopover({ mapImage: null });

    const button = screen.getByText("openMap");
    expect(button).toBeDisabled();
    expect(screen.getByText("openMapUnavailable")).toBeInTheDocument();

    fireEvent.click(button);
    expect(onOpenMap).not.toHaveBeenCalled();
  });

  it("lists the entities present at the clicked zone", () => {
    renderZonePopover();

    expect(screen.getByTestId("entity-list")).toBeInTheDocument();
    expect(entityListProps).toHaveBeenCalledWith({ zoneId: 7 }, 0);
  });

  it("keeps the attach control closed until Collega personaggio is clicked, pre-filled with the zone and no landmark", () => {
    renderZonePopover();

    expect(attachEntityProps).toHaveBeenCalledWith({
      zoneId: 7,
      poiId: null,
      isOpen: false,
    });
    expect(screen.queryByText("simulate-attach")).not.toBeInTheDocument();
  });

  it("opens the attach control pre-filled with the clicked zone", () => {
    renderZonePopover();

    fireEvent.click(screen.getByText("attach"));

    expect(attachEntityProps).toHaveBeenLastCalledWith({
      zoneId: 7,
      poiId: null,
      isOpen: true,
    });
  });

  it("refreshes the entities list once an attach completes, without reopening the popover", () => {
    renderZonePopover();
    fireEvent.click(screen.getByText("attach"));
    entityListProps.mockClear();

    fireEvent.click(screen.getByText("simulate-attach"));

    expect(entityListProps).toHaveBeenCalledWith({ zoneId: 7 }, 1);
    expect(onClose).not.toHaveBeenCalled();
  });

  // SPEC-023: one entry where T5's un-place and T6's delete used to be two.
  // Which of the two happens is the dialog's question, not the popover's.
  it("offers exactly one destructive entry, and nothing happens until it is opened", () => {
    renderZonePopover();

    expect(screen.getAllByText("remove")).toHaveLength(1);
    expect(removePlaceProps).toHaveBeenCalledWith({
      placeId: 7,
      placeTitle: place.title,
      parentTitle,
      isRoot: false,
      isOpen: false,
      offersUnplace: true,
    });
    expect(onUnplace).not.toHaveBeenCalled();
    expect(screen.queryByText("simulate-delete")).not.toBeInTheDocument();
  });

  it("opens the question, pre-filled with the clicked place and its parent, when Rimuovi is clicked", () => {
    renderZonePopover();

    fireEvent.click(screen.getByText("remove"));

    expect(removePlaceProps).toHaveBeenLastCalledWith({
      placeId: 7,
      placeTitle: place.title,
      parentTitle,
      isRoot: false,
      isOpen: true,
      offersUnplace: true,
    });
  });

  it("calls onUnplace with the clicked place when that is the outcome the dialog returns", () => {
    renderZonePopover();
    fireEvent.click(screen.getByText("remove"));

    fireEvent.click(screen.getByText("simulate-unplace"));

    expect(onUnplace).toHaveBeenCalledWith(place);
    expect(onUnplace).toHaveBeenCalledTimes(1);
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it("calls onDeleted once the deletion confirms, without calling onUnplace or onClose itself", () => {
    renderZonePopover();
    fireEvent.click(screen.getByText("remove"));

    fireEvent.click(screen.getByText("simulate-delete"));

    expect(onDeleted).toHaveBeenCalledTimes(1);
    expect(onUnplace).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("renders no landmark-only action", () => {
    renderZonePopover();

    expect(screen.queryByText("editLandmark")).not.toBeInTheDocument();
    expect(removeLandmarkProps).not.toHaveBeenCalled();
  });

  it("does not close on a click inside a Headless UI portal (the attach modal escapes popoverRef)", async () => {
    renderZonePopover();
    await flushOutsideClickTimeout();

    const portalNode = document.createElement("div");
    portalNode.setAttribute("data-headlessui-portal", "");
    document.body.appendChild(portalNode);

    fireEvent.mouseDown(portalNode);

    expect(onClose).not.toHaveBeenCalled();
    document.body.removeChild(portalNode);
  });

  it("does not close on a click inside an open native modal dialog", async () => {
    renderZonePopover();
    await flushOutsideClickTimeout();

    const modal = document.createElement("dialog");
    modal.setAttribute("open", "");
    const button = document.createElement("button");
    modal.append(button);
    document.body.append(modal);

    fireEvent.mouseDown(button);

    expect(onClose).not.toHaveBeenCalled();
    modal.remove();
  });

  it("leaves Escape pressed inside a native modal dialog to that dialog", () => {
    renderZonePopover();

    const modal = document.createElement("dialog");
    modal.setAttribute("open", "");
    const button = document.createElement("button");
    modal.append(button);
    document.body.append(modal);

    fireEvent.keyDown(button, { key: "Escape" });

    expect(onClose).not.toHaveBeenCalled();
    modal.remove();
  });

  it("closes on Escape", () => {
    renderZonePopover();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes when the close button is clicked", () => {
    renderZonePopover();

    fireEvent.click(screen.getByLabelText("close"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes on outside click but not on a click inside the popover", async () => {
    renderZonePopover();
    await flushOutsideClickTimeout();

    fireEvent.mouseDown(screen.getByText("Taverna del Gallo Robin"));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.mouseDown(document.body);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("recomputes its position when the map pans or zooms", () => {
    renderZonePopover();
    latLngToContainerPoint.mockClear();
    latLngToContainerPoint.mockReturnValue({ x: 99, y: 88 });

    act(() => {
      mapHandlers["move"]?.();
    });

    expect(latLngToContainerPoint).toHaveBeenCalledWith([10, 20]);
    expect(screen.getByRole("dialog")).toHaveStyle({
      left: "99px",
      top: "88px",
    });
  });

  it("tears down its map listeners on unmount", () => {
    const { unmount } = renderZonePopover();

    unmount();

    expect(mapOff).toHaveBeenCalledWith("move", expect.any(Function));
    expect(mapOff).toHaveBeenCalledWith("zoom", expect.any(Function));
  });
});

describe("PlacePopover — landmark (SPEC-016 T7)", () => {
  it("positions itself at the clicked landmark's lat/lng", () => {
    renderLandmarkPopover();

    expect(latLngToContainerPoint).toHaveBeenCalledWith([12, 24]);
  });

  it("shows the landmark's title and description", () => {
    renderLandmarkPopover();

    expect(screen.getByText("Fontana del Corvo")).toBeInTheDocument();
    expect(screen.getByText("A weathered stone fountain.")).toBeInTheDocument();
  });

  it("omits the description block when the landmark has none", () => {
    renderLandmarkPopover({ description: undefined });

    expect(
      screen.queryByText("A weathered stone fountain.")
    ).not.toBeInTheDocument();
  });

  it("lists the entities present at the clicked landmark, keyed by poiId", () => {
    renderLandmarkPopover();

    expect(entityListProps).toHaveBeenCalledWith({ poiId: 42 }, 0);
  });

  it("pre-fills the attach control with the enclosing zone and the landmark itself", () => {
    renderLandmarkPopover();

    fireEvent.click(screen.getByText("attach"));

    expect(attachEntityProps).toHaveBeenLastCalledWith({
      zoneId: parentId,
      poiId: 42,
      isOpen: true,
    });
  });

  /**
   * TD-108 at this boundary. The popover used to derive the row id with
   * `Number(poi.id)`, which is correct only while the client key happens to
   * be the stringified database id — true after a `loadPOIs`, false for a
   * landmark created in this session, where `POI.id` is the key
   * `usePOIManager` deliberately never swaps. `Number("poi-1788…")` is
   * `NaN`, Prisma serialises that to `null`, and the query became
   * `WHERE "poiId" IS NULL`: reproduced against the real database on
   * 2026-09-09, the popover listed all 119 NPCs and 5 deities as present at
   * a landmark that had none.
   */
  it("addresses the row, not the client key, for a landmark created in this session", () => {
    renderLandmarkPopover({ id: "poi-1788881303808-3f2a9" }, 4242);

    expect(entityListProps).toHaveBeenCalledWith({ poiId: 4242 }, 0);

    fireEvent.click(screen.getByText("attach"));

    expect(attachEntityProps).toHaveBeenLastCalledWith({
      zoneId: parentId,
      poiId: 4242,
      isOpen: true,
    });
  });

  it("renders no zone-only action", () => {
    renderLandmarkPopover();

    expect(screen.queryByText("openMap")).not.toBeInTheDocument();
    expect(screen.queryByText("editZone")).not.toBeInTheDocument();
    expect(removePlaceProps).not.toHaveBeenCalled();
    // "Rimuovi" left this list in SPEC-017 T10 and SPEC-023: un-placing is
    // the one zone action a landmark now shares (a pool that only zones can
    // enter cannot move a landmark anywhere), and the single question it is
    // asked through is deliberately the same in both.
  });

  // TD-104 — the gap this closed: a zone's popover offered attach, unplace,
  // delete and open-map, and no edit of any kind, while a landmark had
  // "Modifica" from the very same popover.
  it("calls onEditZone with the clicked place when Modifica is clicked", () => {
    const currentPlace = { ...place };
    renderPopover({ kind: "zone", place: currentPlace });

    fireEvent.click(screen.getByText("editZone"));

    expect(onEditZone).toHaveBeenCalledWith(currentPlace);
    expect(onEditZone).toHaveBeenCalledTimes(1);
  });

  // One entry, not two (the DM, 2026-08-30) — the area's redraw lives
  // inside the panel this opens, not beside it in the popover. Since the
  // right-click entry has gone too, this is now the whole edit surface a
  // zone has, which makes its presence load-bearing rather than convenient.
  it("offers exactly one edit entry for a zone", () => {
    renderPopover({ kind: "zone", place });

    expect(screen.getAllByText("editZone")).toHaveLength(1);
    expect(screen.queryByText("editLandmark")).not.toBeInTheDocument();
  });

  it("calls onEditLandmark with the clicked landmark when Modifica is clicked", () => {
    const currentPoi = { ...poi };
    renderPopover({ kind: "poi", poi: currentPoi, poiId: LANDMARK_ROW_ID });

    fireEvent.click(screen.getByText("editLandmark"));

    expect(onEditLandmark).toHaveBeenCalledWith(currentPoi);
    expect(onEditLandmark).toHaveBeenCalledTimes(1);
  });

  // SPEC-023: a landmark's two entries became one question too, and it is
  // the landmark's own dialog — not the zone's, whose counts are about
  // children a landmark cannot have. Its one count, the characters attached
  // (TD-147), is read by the row id and names the place they stay in.
  it("offers a landmark exactly one destructive entry, asking nothing until it is opened", () => {
    renderPopover({ kind: "poi", poi: { ...poi }, poiId: LANDMARK_ROW_ID });

    expect(screen.getAllByText("remove")).toHaveLength(1);
    expect(removeLandmarkProps).toHaveBeenCalledWith({
      landmarkId: LANDMARK_ROW_ID,
      landmarkTitle: poi.title,
      parentTitle,
      isOpen: false,
    });
    expect(onUnplaceLandmark).not.toHaveBeenCalled();
    expect(onDeleteLandmark).not.toHaveBeenCalled();
    expect(removePlaceProps).not.toHaveBeenCalled();
  });

  it("opens the landmark's question, named after it, when Rimuovi is clicked", () => {
    renderPopover({ kind: "poi", poi: { ...poi }, poiId: LANDMARK_ROW_ID });

    fireEvent.click(screen.getByText("remove"));

    expect(removeLandmarkProps).toHaveBeenLastCalledWith({
      landmarkId: LANDMARK_ROW_ID,
      landmarkTitle: poi.title,
      parentTitle,
      isOpen: true,
    });
  });

  it("offers a landmark the same un-place a zone has (SPEC-017 T10)", () => {
    const currentPoi = { ...poi };
    renderPopover({ kind: "poi", poi: currentPoi, poiId: LANDMARK_ROW_ID });

    fireEvent.click(screen.getByText("remove"));
    fireEvent.click(screen.getByText("simulate-landmark-unplace"));

    // The parity SPEC-016 T5 left out: without it a landmark could only
    // reach the pool as a side effect of deleting its zone, so moving one
    // between maps was unreachable however good the picker got.
    expect(onUnplaceLandmark).toHaveBeenCalledWith(currentPoi);
    expect(onUnplaceLandmark).toHaveBeenCalledTimes(1);
    expect(onDeleteLandmark).not.toHaveBeenCalled();
  });

  it("calls onDeleteLandmark with the clicked landmark when that is the outcome chosen", () => {
    const currentPoi = { ...poi };
    renderPopover({ kind: "poi", poi: currentPoi, poiId: LANDMARK_ROW_ID });

    fireEvent.click(screen.getByText("remove"));
    fireEvent.click(screen.getByText("simulate-landmark-delete"));

    expect(onDeleteLandmark).toHaveBeenCalledWith(currentPoi);
    expect(onDeleteLandmark).toHaveBeenCalledTimes(1);
    expect(onUnplaceLandmark).not.toHaveBeenCalled();
  });
  describe("the place's picture (SPEC-020 T4)", () => {
    it("shows a zone's picture at display size, by id, named after the place", () => {
      renderPopover({ kind: "zone", place: { ...place, imageId: 12 } });

      const img = screen.getByRole("img", { name: place.title });
      expect(img).toHaveAttribute(
        "src",
        "/api/record-images/by-id/12?size=display"
      );
      expect(img).toHaveAttribute("width");
      expect(img).toHaveAttribute("height");
    });

    it("shows no image for a zone without one", () => {
      renderPopover();
      expect(screen.queryByRole("img")).not.toBeInTheDocument();
    });

    it("shows no image for a landmark", () => {
      renderPopover({ kind: "poi", poi, poiId: LANDMARK_ROW_ID });
      expect(screen.queryByRole("img")).not.toBeInTheDocument();
    });
  });
});

describe("PlacePopover — reveal (SPEC-022 T6b)", () => {
  it("opens the reveal dialog for a zone, by its row id", () => {
    renderZonePopover();

    fireEvent.click(screen.getByRole("button", { name: "reveal" }));

    expect(screen.getByText("reveal dialog open")).toBeInTheDocument();
    expect(revealDialogProps).toHaveBeenLastCalledWith(
      expect.objectContaining({
        kind: "zone",
        placeId: place.id,
        title: place.title,
        isOpen: true,
      })
    );
  });

  it("opens it for a landmark by the row id, not the marker's client key", () => {
    renderLandmarkPopover();

    fireEvent.click(screen.getByRole("button", { name: "reveal" }));

    expect(revealDialogProps).toHaveBeenLastCalledWith(
      expect.objectContaining({
        kind: "poi",
        placeId: LANDMARK_ROW_ID,
        isOpen: true,
      })
    );
  });
});

describe("PlacePopover — other names (SPEC-043)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows a place's other names under its title", () => {
    renderPopover({
      kind: "zone",
      place: { ...place, searchAliases: "Il Gallo\nRobin's" },
    });

    // The test setup's next-intl mock echoes the key, not the list; the
    // list itself is `AlsoKnownAs.test.tsx`'s.
    expect(screen.getByTestId("also-known-as")).toBeInTheDocument();
  });

  it("shows no line for a place without, nor for a landmark", () => {
    renderPopover();
    expect(screen.queryByTestId("also-known-as")).toBeNull();

    renderPopover({ kind: "poi", poi, poiId: LANDMARK_ROW_ID });
    expect(screen.queryByTestId("also-known-as")).toBeNull();
  });
});
