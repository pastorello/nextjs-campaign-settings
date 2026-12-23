import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { rectangleFootprint } from "@/app/modules/maps/lib/utils/footprint";

const { fetchPlaceChildren, updateZonePosition } = vi.hoisted(() => ({
  fetchPlaceChildren: vi.fn(),
  updateZonePosition: vi.fn(),
}));
vi.mock("@/app/lib/data/maps/fetchPlaceChildren", () => ({
  default: fetchPlaceChildren,
}));
vi.mock("@/app/lib/data/maps/updateZonePosition", () => ({
  default: updateZonePosition,
}));

const { notifyError } = vi.hoisted(() => ({ notifyError: vi.fn() }));
vi.mock("@/app/lib/notifications/notify", () => ({
  notifyError,
  notifySuccess: vi.fn(),
}));

// `next-intl` is already mocked globally in vitest.setup.ts (echoes the
// key back), which is enough for this hook's one `t()` call.

const fakeMap = {
  hasLayer: vi.fn(() => true),
  removeLayer: vi.fn(),
};
vi.mock("@/app/modules/maps/hooks/useLeafletMap", () => ({
  useLeafletMap: () => fakeMap,
}));

const clickHandlers = new Map<unknown, () => void>();
// TD-133 — each fake layer's element and the `keydown` handler
// `makeKeyboardActivatable` attaches, keyed like the maps above.
type KeydownHandler = (event: { originalEvent: KeyboardEvent }) => void;
const keydownHandlers = new Map<unknown, KeydownHandler>();
const layerElements = new Map<unknown, HTMLElement>();
function pressKey(instance: unknown, key: string) {
  keydownHandlers.get(instance)?.({
    originalEvent: new KeyboardEvent("keydown", { key, cancelable: true }),
  });
}
const dragendHandlers = new Map<unknown, () => void>();
const markerAddTo = vi.fn();
const markerBindTooltip = vi.fn();
const markerGetLatLng = vi.fn(() => ({ lat: 99, lng: 88 }));
const marker = vi.fn((..._args: unknown[]) => {
  const instance = {
    addTo: markerAddTo,
    bindTooltip: markerBindTooltip,
    getLatLng: markerGetLatLng,
    getElement: () => layerElements.get(instance),
    on: vi.fn((event: string, handler: () => void) => {
      if (event === "click") clickHandlers.set(instance, handler);
      if (event === "dragend") dragendHandlers.set(instance, handler);
      if (event === "keydown") keydownHandlers.set(instance, handler);
    }),
  };
  layerElements.set(instance, document.createElement("div"));
  markerAddTo.mockReturnValue(instance);
  return instance;
});

const polygonClickHandlers = new Map<unknown, () => void>();
const polygonAddTo = vi.fn();
const polygonBindTooltip = vi.fn();
const polygonOpenTooltip = vi.fn();
const polygon = vi.fn((..._args: unknown[]) => {
  const instance = {
    addTo: polygonAddTo,
    bindTooltip: polygonBindTooltip,
    openTooltip: polygonOpenTooltip,
    getElement: () => layerElements.get(instance),
    on: vi.fn((event: string, handler: () => void) => {
      if (event === "click") polygonClickHandlers.set(instance, handler);
      if (event === "keydown") keydownHandlers.set(instance, handler);
    }),
  };
  layerElements.set(instance, document.createElement("div"));
  polygonAddTo.mockReturnValue(instance);
  return instance;
});
vi.mock("leaflet", () => ({
  marker: (...args: unknown[]) => marker(...args),
  polygon: (...args: unknown[]) => polygon(...args),
  divIcon: vi.fn(() => ({})),
}));

function row(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 1,
    title: "Kingdom of Kang",
    description: null,
    kind: "region",
    lat: 10,
    lng: 20,
    category: null,
    mapImage: "kang.png",
    mapBounds: null,
    mapInitialView: null,
    mapInitialZoom: null,
    footprint: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

import { useNavigableChildren } from "./useNavigableChildren";

describe("useNavigableChildren", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clickHandlers.clear();
    dragendHandlers.clear();
    updateZonePosition.mockResolvedValue({ ok: true });
  });

  it("fetches this place's children scoped by parentId", async () => {
    fetchPlaceChildren.mockResolvedValue([]);

    renderHook(() => useNavigableChildren(42, vi.fn()));

    await waitFor(() => expect(fetchPlaceChildren).toHaveBeenCalledWith(42));
  });

  it("refetches when refetchToken changes, e.g. after MapPOIPanel creates a region", async () => {
    fetchPlaceChildren.mockResolvedValue([]);

    const { rerender } = renderHook(
      ({ token }: { token: number }) =>
        useNavigableChildren(42, vi.fn(), token),
      { initialProps: { token: 0 } }
    );
    await waitFor(() => expect(fetchPlaceChildren).toHaveBeenCalledTimes(1));

    rerender({ token: 1 });

    await waitFor(() => expect(fetchPlaceChildren).toHaveBeenCalledTimes(2));
  });

  it("exposes only navigable kinds — not poi", async () => {
    fetchPlaceChildren.mockResolvedValue([
      row({ id: 1, kind: "region" }),
      row({ id: 2, kind: "poi", category: "religion", mapImage: null }),
      row({ id: 5, kind: "plane" }),
      row({ id: 6, kind: "city" }),
      row({ id: 7, kind: "dungeon" }),
    ]);

    const { result } = renderHook(() => useNavigableChildren(1, vi.fn()));

    await waitFor(() => expect(result.current).toHaveLength(4));
    expect(result.current.map((c) => c.id)).toEqual([1, 5, 6, 7]);
  });

  it("includes a positioned child with no map of its own yet (SPEC-007 T1)", async () => {
    fetchPlaceChildren.mockResolvedValue([
      row({ id: 1, kind: "region" }),
      row({ id: 4, kind: "region", mapImage: null }),
    ]);

    const { result } = renderHook(() => useNavigableChildren(1, vi.fn()));

    await waitFor(() => expect(result.current).toHaveLength(2));
    expect(result.current.find((c) => c.id === 4)).toMatchObject({
      mapImage: null,
    });
  });

  it("excludes a mapless child that has not been positioned yet", async () => {
    fetchPlaceChildren.mockResolvedValue([
      row({ id: 1, kind: "region" }),
      row({ id: 4, kind: "region", mapImage: null, lat: null, lng: null }),
    ]);

    const { result } = renderHook(() => useNavigableChildren(1, vi.fn()));

    await waitFor(() => expect(result.current).toHaveLength(1));
    expect(result.current.map((c) => c.id)).toEqual([1]);
  });

  it("adds a marker to the map for each navigable child", async () => {
    fetchPlaceChildren.mockResolvedValue([row({ id: 1 })]);

    renderHook(() => useNavigableChildren(1, vi.fn()));

    await waitFor(() =>
      expect(marker).toHaveBeenCalledWith([10, 20], expect.any(Object))
    );
    expect(markerAddTo).toHaveBeenCalledWith(fakeMap);
  });

  it("tags each marker with its place's key, for the selection (SPEC-035 §5.6)", async () => {
    fetchPlaceChildren.mockResolvedValue([row({ id: 7 })]);

    renderHook(() => useNavigableChildren(1, vi.fn()));

    await waitFor(() => expect(markerAddTo).toHaveBeenCalled());
    const instance = markerAddTo.mock.results[0]?.value as {
      getElement: () => Element | undefined;
    };
    expect(instance.getElement()?.getAttribute("data-map-key")).toBe("place-7");
  });

  it("calls onPlaceClick with the child when its marker is clicked", async () => {
    fetchPlaceChildren.mockResolvedValue([row({ id: 7, title: "Kang" })]);
    const onPlaceClick = vi.fn();

    renderHook(() => useNavigableChildren(1, onPlaceClick));

    await waitFor(() => expect(clickHandlers.size).toBe(1));
    const handler = [...clickHandlers.values()][0];
    handler?.();

    expect(onPlaceClick).toHaveBeenCalledWith({
      id: 7,
      title: "Kang",
      description: null,
      lat: 10,
      lng: 20,
      mapImage: "kang.png",
      mapBounds: null,
      mapInitialView: null,
      mapInitialZoom: null,
      footprint: null,
    });
  });
});

describe("useNavigableChildren — keyboard (TD-133)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clickHandlers.clear();
    polygonClickHandlers.clear();
    keydownHandlers.clear();
    layerElements.clear();
  });

  it("names a pin after its place and opens the popover on Enter or Space", async () => {
    fetchPlaceChildren.mockResolvedValue([row({ id: 7, title: "Kang" })]);
    const onPlaceClick = vi.fn();

    renderHook(() => useNavigableChildren(1, onPlaceClick));

    await waitFor(() => expect(keydownHandlers.size).toBe(1));
    const instance = markerAddTo.mock.results[0]?.value as unknown;
    expect(layerElements.get(instance)?.getAttribute("aria-label")).toBe(
      "Kang"
    );
    expect(marker).toHaveBeenCalledWith(
      [10, 20],
      expect.objectContaining({ keyboard: true })
    );

    pressKey(instance, "Tab");
    expect(onPlaceClick).not.toHaveBeenCalled();

    pressKey(instance, "Enter");
    pressKey(instance, " ");
    expect(onPlaceClick).toHaveBeenCalledTimes(2);
    // The focused element rides along, for the popover to return focus to.
    expect(onPlaceClick).toHaveBeenCalledWith(
      expect.objectContaining({ id: 7, title: "Kang" }),
      layerElements.get(instance)
    );
  });

  it("makes an area focusable and opens its popover on Enter", async () => {
    fetchPlaceChildren.mockResolvedValue([
      row({
        id: 3,
        title: "Kingdom of Kang",
        footprint: rectangleFootprint([0, 0], [10, 20]),
      }),
    ]);
    const onPlaceClick = vi.fn();

    renderHook(() => useNavigableChildren(1, onPlaceClick));

    await waitFor(() => expect(keydownHandlers.size).toBe(1));
    const instance = polygonAddTo.mock.results[0]?.value as unknown;
    const element = layerElements.get(instance);
    expect(element?.getAttribute("tabindex")).toBe("0");
    expect(element?.getAttribute("role")).toBe("button");
    expect(element?.getAttribute("aria-label")).toBe("Kingdom of Kang");

    pressKey(instance, "Enter");
    expect(onPlaceClick).toHaveBeenCalledWith(
      expect.objectContaining({ id: 3 }),
      element
    );
  });
});

describe("useNavigableChildren — areas (SPEC-009 T2)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clickHandlers.clear();
    dragendHandlers.clear();
    polygonClickHandlers.clear();
    updateZonePosition.mockResolvedValue({ ok: true });
  });

  it("renders a child with a footprint as its outline, not a marker", async () => {
    fetchPlaceChildren.mockResolvedValue([
      row({
        id: 3,
        title: "Kingdom of Kang",
        footprint: rectangleFootprint([0, 0], [10, 20]),
      }),
    ]);

    renderHook(() => useNavigableChildren(1, vi.fn()));

    await waitFor(() =>
      expect(polygon).toHaveBeenCalledWith(
        rectangleFootprint([0, 0], [10, 20]).ring,
        expect.any(Object)
      )
    );
    expect(polygonAddTo).toHaveBeenCalledWith(fakeMap);
    expect(marker).not.toHaveBeenCalled();
  });

  it("tags the area with its place's key, for the selection (SPEC-035 §5.6)", async () => {
    fetchPlaceChildren.mockResolvedValue([
      row({ id: 4, footprint: rectangleFootprint([0, 0], [10, 20]) }),
    ]);

    renderHook(() => useNavigableChildren(1, vi.fn()));

    await waitFor(() => expect(polygonAddTo).toHaveBeenCalled());
    const instance = polygonAddTo.mock.results[0]?.value as {
      getElement: () => Element | undefined;
    };
    expect(instance.getElement()?.getAttribute("data-map-key")).toBe("place-4");
  });

  it("binds a permanent, centered tooltip with the area's title", async () => {
    fetchPlaceChildren.mockResolvedValue([
      row({
        id: 3,
        title: "Kingdom of Kang",
        footprint: rectangleFootprint([0, 0], [10, 20]),
      }),
    ]);

    renderHook(() => useNavigableChildren(1, vi.fn()));

    await waitFor(() => expect(polygonBindTooltip).toHaveBeenCalled());
    expect(polygonBindTooltip).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      expect.objectContaining({ permanent: true, direction: "center" })
    );
    const [label] = polygonBindTooltip.mock.calls[0] as [HTMLElement];
    expect(label.textContent).toBe("Kingdom of Kang");
  });

  // TD-173: Leaflet writes a string with `innerHTML`, so a title must reach
  // it as an element holding text.
  it("binds a title that holds markup as plain text, on an area and a pin", async () => {
    const title = '<img src="x" onerror="steal()"><b>Kang</b>';
    fetchPlaceChildren.mockResolvedValue([
      row({ id: 3, title, footprint: rectangleFootprint([0, 0], [10, 20]) }),
      row({ id: 4, title }),
    ]);

    renderHook(() => useNavigableChildren(1, vi.fn()));

    await waitFor(() => expect(markerBindTooltip).toHaveBeenCalled());
    for (const bind of [polygonBindTooltip, markerBindTooltip]) {
      const [label] = bind.mock.calls[0] as [HTMLElement];
      expect(label).toBeInstanceOf(HTMLElement);
      expect(label.textContent).toBe(title);
      expect(label.children).toHaveLength(0);
    }
  });

  // SPEC-024 §5: a concave region's centroid can fall outside it, so the
  // label sits at the stored centre, a point guaranteed inside.
  it("anchors the label at the stored centre, not the shape's centroid", async () => {
    fetchPlaceChildren.mockResolvedValue([
      row({
        id: 3,
        title: "Kingdom of Kang",
        lat: 4,
        lng: 7,
        footprint: rectangleFootprint([0, 0], [10, 20]),
      }),
    ]);

    renderHook(() => useNavigableChildren(1, vi.fn()));

    await waitFor(() =>
      expect(polygonOpenTooltip).toHaveBeenCalledWith([4, 7])
    );
  });

  it("calls onPlaceClick with the child when the area is clicked", async () => {
    fetchPlaceChildren.mockResolvedValue([
      row({
        id: 3,
        title: "Kingdom of Kang",
        footprint: rectangleFootprint([0, 0], [10, 20]),
      }),
    ]);
    const onPlaceClick = vi.fn();

    renderHook(() => useNavigableChildren(1, onPlaceClick));

    await waitFor(() => expect(polygonClickHandlers.size).toBe(1));
    polygonClickHandlers.values().next().value?.();

    expect(onPlaceClick).toHaveBeenCalledWith(
      expect.objectContaining({ id: 3, title: "Kingdom of Kang" })
    );
  });

  it("still renders a point child (no footprint) as a marker", async () => {
    fetchPlaceChildren.mockResolvedValue([row({ id: 1, footprint: null })]);

    renderHook(() => useNavigableChildren(1, vi.fn()));

    await waitFor(() => expect(marker).toHaveBeenCalled());
    expect(polygon).not.toHaveBeenCalled();
  });

  it("hides the area matching editingChildId while its redraw gesture is armed (SPEC-009 T5)", async () => {
    fetchPlaceChildren.mockResolvedValue([
      row({
        id: 3,
        title: "Kingdom of Kang",
        footprint: rectangleFootprint([0, 0], [10, 20]),
      }),
      row({
        id: 4,
        title: "Orc Kingdom",
        footprint: rectangleFootprint([30, 30], [40, 40]),
      }),
    ]);

    renderHook(() => useNavigableChildren(1, vi.fn(), 0, 3));

    await waitFor(() => expect(polygon).toHaveBeenCalledTimes(1));
    expect(polygon).toHaveBeenCalledWith(
      rectangleFootprint([30, 30], [40, 40]).ring,
      expect.any(Object)
    );
  });

  it("shows the area again once editingChildId no longer matches it", async () => {
    fetchPlaceChildren.mockResolvedValue([
      row({
        id: 3,
        title: "Kingdom of Kang",
        footprint: rectangleFootprint([0, 0], [10, 20]),
      }),
    ]);

    const { rerender } = renderHook<void, { editingId: number | null }>(
      ({ editingId }) => useNavigableChildren(1, vi.fn(), 0, editingId),
      { initialProps: { editingId: 3 } }
    );
    await waitFor(() => expect(fetchPlaceChildren).toHaveBeenCalledTimes(1));
    // The only child is excluded by `editingChildId`, so there is no
    // positive call to synchronize on the way the other tests in this file
    // do (wait for `marker`/`polygon`, then assert the other one wasn't
    // called). Flushing microtasks here lets the draw effect's dynamic
    // `import("leaflet")` and its skip-pass actually settle before the
    // rerender below starts a second, overlapping effect instance — without
    // this the assertion above passed vacuously before the first draw had
    // run, and the two instances raced (source of an intermittent CI
    // failure, 2026-08-13).
    await act(async () => {});
    expect(polygon).not.toHaveBeenCalled();

    rerender({ editingId: null });

    await waitFor(() => expect(polygon).toHaveBeenCalledTimes(1));
  });
});

describe("useNavigableChildren — drag to reposition (TD-71, SPEC-005 §5.B)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clickHandlers.clear();
    dragendHandlers.clear();
    updateZonePosition.mockResolvedValue({ ok: true });
  });

  it("renders the marker as draggable", async () => {
    fetchPlaceChildren.mockResolvedValue([row({ id: 1 })]);

    renderHook(() => useNavigableChildren(1, vi.fn()));

    await waitFor(() => expect(marker).toHaveBeenCalled());
    const options = marker.mock.calls[0]?.[1] as { draggable?: boolean };
    expect(options.draggable).toBe(true);
  });

  // SPEC-022 T7: a reposition is the DM's.
  it("renders the marker fixed on a player's read-only map", async () => {
    fetchPlaceChildren.mockResolvedValue([row({ id: 1 })]);

    renderHook(() => useNavigableChildren(1, vi.fn(), 0, null, true));

    await waitFor(() => expect(marker).toHaveBeenCalled());
    const options = marker.mock.calls[0]?.[1] as { draggable?: boolean };
    expect(options.draggable).toBe(false);
  });

  it("sends id/lat/lng on drop, never category", async () => {
    fetchPlaceChildren.mockResolvedValue([row({ id: 1 })]);

    renderHook(() => useNavigableChildren(1, vi.fn()));
    await waitFor(() => expect(dragendHandlers.size).toBe(1));

    await act(async () => {
      dragendHandlers.values().next().value?.();
      await Promise.resolve();
    });

    await waitFor(() =>
      // A drag is a reposition, never a placement (TD-93) — this row is
      // already on the map by definition, so it goes to
      // `updateZonePosition` and never to `placeZone` (SPEC-017 T3).
      expect(updateZonePosition).toHaveBeenCalledWith({
        id: 1,
        lat: 99,
        lng: 88,
      })
    );
  });

  it("does not call onPlaceClick for the click Leaflet may fire right after a drag", async () => {
    fetchPlaceChildren.mockResolvedValue([row({ id: 1 })]);
    const onPlaceClick = vi.fn();

    renderHook(() => useNavigableChildren(1, onPlaceClick));
    await waitFor(() => expect(dragendHandlers.size).toBe(1));

    await act(async () => {
      dragendHandlers.values().next().value?.();
      clickHandlers.values().next().value?.();
      await Promise.resolve();
    });

    expect(onPlaceClick).not.toHaveBeenCalled();
  });

  it("still calls onPlaceClick on a genuine click with no preceding drag", async () => {
    fetchPlaceChildren.mockResolvedValue([row({ id: 1 })]);
    const onPlaceClick = vi.fn();

    renderHook(() => useNavigableChildren(1, onPlaceClick));
    await waitFor(() => expect(clickHandlers.size).toBe(1));

    clickHandlers.values().next().value?.();

    expect(onPlaceClick).toHaveBeenCalled();
  });

  it("reverts the position and notifies when the server rejects the drag", async () => {
    updateZonePosition.mockResolvedValue({ ok: false });
    fetchPlaceChildren.mockResolvedValue([
      row({ id: 1, title: "Kang", lat: 10, lng: 20 }),
    ]);

    const { result } = renderHook(() => useNavigableChildren(1, vi.fn()));
    await waitFor(() => expect(dragendHandlers.size).toBe(1));

    await act(async () => {
      dragendHandlers.values().next().value?.();
      await Promise.resolve();
    });

    await waitFor(() =>
      expect(notifyError).toHaveBeenCalledWith("placePositionFailed")
    );
    expect(result.current[0]).toMatchObject({ lat: 10, lng: 20 });
  });
});
