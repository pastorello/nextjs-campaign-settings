import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MapProvider } from "@/app/modules/maps/contexts/MapContext";
import type PlaceChild from "@/app/lib/definitions/interfaces/maps/PlaceChild";

// The Server Actions the hook now persists through. `vi.hoisted` because the
// mock factories below are hoisted above this file's own statements.
const { fetchPlaceChildren, createPoi, updatePoi, deletePoi, unplaceLandmark } =
  vi.hoisted(() => ({
    fetchPlaceChildren: vi.fn(),
    createPoi: vi.fn(),
    updatePoi: vi.fn(),
    deletePoi: vi.fn(),
    unplaceLandmark: vi.fn(),
  }));

vi.mock("@/app/lib/data/maps/fetchPlaceChildren", () => ({
  default: fetchPlaceChildren,
}));
vi.mock("@/app/lib/data/maps/createPoi", () => ({ default: createPoi }));
vi.mock("@/app/lib/data/maps/updatePoi", () => ({ default: updatePoi }));
vi.mock("@/app/lib/data/maps/deletePoi", () => ({ default: deletePoi }));
vi.mock("@/app/lib/data/maps/unplaceLandmark", () => ({
  default: unplaceLandmark,
}));

const { notifyError } = vi.hoisted(() => ({ notifyError: vi.fn() }));
vi.mock("@/app/lib/notifications/notify", () => ({
  notifyError,
  notifySuccess: vi.fn(),
}));

// The hook resolves its failure copy through next-intl; the catalogues are
// TD-21's and covered by `messages/messages.test.ts`. Here only the key
// matters, so the message function echoes it back.
//
// The translator is a single module-level function, not a fresh arrow per
// call: real `useTranslations` memoises its return value, and a mock that
// returned a new identity every render would model something the library
// does not do. (Written the naive way first, it did exactly that — and the
// hook's mount effect re-fired on every render, which is what put the
// `tRef` in `usePOIManager` there.)
const translate = (key: string) => key;
vi.mock("next-intl", () => ({
  useTranslations: () => translate,
}));

// Marker/drag tests (TD-71, SPEC-005 §5.B) need a real-enough Leaflet map
// present — every other test in this file leaves it null via `MapProvider`'s
// default, which short-circuits `createMarker`/`renderMarkers` before any of
// this runs. Mocking the hook directly, same as `useNavigableChildren.test.ts`,
// is simpler than driving `MapProvider`'s own `setMap`.
const fakeMap = { hasLayer: vi.fn(() => true), removeLayer: vi.fn() };
vi.mock("@/app/modules/maps/hooks/useLeafletMap", () => ({
  useLeafletMap: () => fakeMap,
}));

const dragendHandlers = new Map<unknown, () => void>();
// T7 — the landmark popover's own click plumbing, the same map shape
// `dragendHandlers` already uses.
const clickHandlers = new Map<unknown, () => void>();
// TD-133 — the `keydown` handler `makeKeyboardActivatable` attaches, and the
// icon element it names.
type KeydownHandler = (event: { originalEvent: KeyboardEvent }) => void;
const keydownHandlers = new Map<unknown, KeydownHandler>();
const markerElements = new Map<unknown, HTMLElement>();
const markerGetLatLng = vi.fn(() => ({ lat: 99, lng: 88 }));
const markerAddTo = vi.fn();
const marker = vi.fn((..._args: unknown[]) => {
  const instance = {
    addTo: markerAddTo,
    bindPopup: vi.fn(),
    getLatLng: markerGetLatLng,
    getElement: () => markerElements.get(instance),
    on: vi.fn((event: string, handler: () => void) => {
      if (event === "dragend") dragendHandlers.set(instance, handler);
      if (event === "click") clickHandlers.set(instance, handler);
      if (event === "keydown") keydownHandlers.set(instance, handler);
    }),
  };
  markerElements.set(instance, document.createElement("div"));
  markerAddTo.mockReturnValue(instance);
  return instance;
});
vi.mock("leaflet", () => ({
  marker: (...args: unknown[]) => marker(...args),
  divIcon: vi.fn(() => ({})),
}));

import { usePOIManager } from "./usePOIManager";

const storedRow: PlaceChild = {
  id: 7,
  title: "Tavern",
  description: null,
  kind: "poi",
  lat: 10,
  lng: 20,
  category: "food-drink",
  mapImage: null,
  mapBounds: null,
  mapInitialView: null,
  mapInitialZoom: null,
  footprint: null,
  gridColumns: null,
  gridScale: null,
  imageId: null,
  searchAliases: null,
  createdAt: new Date(1),
  updatedAt: new Date(1),
};

const PARENT_ID = 1;

async function renderLoaded() {
  const rendered = renderHook(() => usePOIManager(PARENT_ID), {
    wrapper: MapProvider,
  });
  await waitFor(() => expect(rendered.result.current.isLoading).toBe(false));
  return rendered;
}

// T7's own variant of `renderLoaded` — the click callback is `usePOIManager`'s
// second, optional argument, so every other describe block's calls (which
// only ever pass `PARENT_ID`) are unaffected by its existence.
async function renderLoadedWithClick(onPOIClick: (poi: unknown) => void) {
  const rendered = renderHook(() => usePOIManager(PARENT_ID, onPOIClick), {
    wrapper: MapProvider,
  });
  await waitFor(() => expect(rendered.result.current.isLoading).toBe(false));
  return rendered;
}

/**
 * Runs a synchronous interaction inside `act`, then lets the Server Action
 * promises it queued settle. The hook's mutators return immediately — that
 * is the whole point of the optimistic path — so the assertions about what
 * the *write* did need a flush that the interaction itself does not await.
 */
async function settle(interaction: () => void) {
  await act(async () => {
    interaction();
    await Promise.resolve();
  });
}

describe("usePOIManager — loading from the server (TD-14)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchPlaceChildren.mockResolvedValue([]);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("loads persisted POIs, keying them by their database id", async () => {
    fetchPlaceChildren.mockResolvedValue([storedRow]);

    const { result } = await renderLoaded();

    expect(result.current.pois).toEqual([
      {
        id: "7",
        title: "Tavern",
        description: undefined,
        lat: 10,
        lng: 20,
        category: "food-drink",
        createdAt: 1,
        updatedAt: 1,
      },
    ]);
  });

  it("discards a row whose category this build does not know", async () => {
    fetchPlaceChildren.mockResolvedValue([
      storedRow,
      { ...storedRow, id: 8, category: "not-a-category" },
    ]);

    const { result } = await renderLoaded();

    expect(result.current.pois).toHaveLength(1);
    expect(console.warn).toHaveBeenCalled();
  });

  it("excludes an unpositioned landmark rather than crashing (SPEC-010 T1)", async () => {
    fetchPlaceChildren.mockResolvedValue([
      storedRow,
      { ...storedRow, id: 9, lat: null, lng: null },
    ]);

    const { result } = await renderLoaded();

    expect(result.current.pois).toEqual([expect.objectContaining({ id: "7" })]);
  });

  it("ignores a sibling that is a region, not a poi", async () => {
    fetchPlaceChildren.mockResolvedValue([
      storedRow,
      {
        ...storedRow,
        id: 9,
        kind: "region",
        lat: null,
        lng: null,
        category: null,
        mapImage: "kang.png",
      },
    ]);

    const { result } = await renderLoaded();

    expect(result.current.pois).toHaveLength(1);
    expect(result.current.pois[0]?.id).toBe("7");
  });

  it("reports a failed load instead of crashing the map", async () => {
    fetchPlaceChildren.mockRejectedValue(new Error("database down"));

    const { result } = await renderLoaded();

    expect(result.current.pois).toEqual([]);
    expect(notifyError).toHaveBeenCalledWith("poiLoadFailed");
  });
});

describe("usePOIManager — optimistic writes (TD-14)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchPlaceChildren.mockResolvedValue([]);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows the POI before the write resolves", async () => {
    // A create that never settles: if the marker only appeared afterwards,
    // this POI would never show up at all.
    createPoi.mockReturnValue(new Promise(() => {}));

    const { result } = await renderLoaded();

    act(() => {
      result.current.addPOI("Tavern", 10, 20, "food-drink");
    });

    expect(result.current.pois).toHaveLength(1);
    expect(result.current.pois[0]?.title).toBe("Tavern");
  });

  it("keeps the POI once the write succeeds", async () => {
    createPoi.mockResolvedValue({ ok: true, id: 42 });

    const { result } = await renderLoaded();

    await settle(() => {
      result.current.addPOI("Tavern", 10, 20, "food-drink");
    });

    expect(result.current.pois).toHaveLength(1);
    expect(notifyError).not.toHaveBeenCalled();
  });

  it("attaches a new POI to the place currently being viewed", async () => {
    createPoi.mockResolvedValue({ ok: true, id: 42 });

    const { result } = await renderLoaded();

    await settle(() => {
      result.current.addPOI("Tavern", 10, 20, "food-drink");
    });

    expect(createPoi).toHaveBeenCalledWith(
      expect.objectContaining({ zoneId: PARENT_ID })
    );
  });

  it("rolls the POI back and reports when the write is rejected", async () => {
    createPoi.mockResolvedValue({
      ok: false,
      errors: { title: ["Too short"] },
    });

    const { result } = await renderLoaded();

    await settle(() => {
      result.current.addPOI("Tavern", 10, 20, "food-drink");
    });

    expect(result.current.pois).toEqual([]);
    expect(notifyError).toHaveBeenCalledWith("poiSaveFailed");
  });

  it("rolls the POI back when the write throws", async () => {
    createPoi.mockRejectedValue(new Error("network down"));

    const { result } = await renderLoaded();

    await settle(() => {
      result.current.addPOI("Tavern", 10, 20, "food-drink");
    });

    expect(result.current.pois).toEqual([]);
    expect(notifyError).toHaveBeenCalledWith("poiSaveFailed");
  });

  it("settles two rapid adds into two POIs with distinct ids", async () => {
    createPoi
      .mockResolvedValueOnce({ ok: true, id: 1 })
      .mockResolvedValueOnce({ ok: true, id: 2 });

    const { result } = await renderLoaded();

    await settle(() => {
      result.current.addPOI("First", 1, 1, "food-drink");
      result.current.addPOI("Second", 2, 2, "lodging");
    });

    expect(result.current.pois).toHaveLength(2);
    expect(result.current.pois.map((poi) => poi.title)).toEqual([
      "First",
      "Second",
    ]);

    const ids = result.current.pois.map((poi) => poi.id);
    expect(new Set(ids).size).toBe(2);
    expect(createPoi).toHaveBeenCalledTimes(2);
  });

  it("deletes a POI created in the same session using its real id", async () => {
    createPoi.mockResolvedValue({ ok: true, id: 42 });
    deletePoi.mockResolvedValue(undefined);

    const { result } = await renderLoaded();

    let createdId = "";
    await settle(() => {
      createdId = result.current.addPOI("Tavern", 10, 20, "food-drink").id;
    });

    await settle(() => {
      result.current.deletePOI(createdId);
    });

    expect(result.current.pois).toEqual([]);
    expect(deletePoi).toHaveBeenCalledWith(42);
  });

  it("deletes a POI queued behind a still-pending create", async () => {
    // The create resolves only after the delete has been issued — the case
    // that has no server id at the moment the user asks for the deletion.
    let resolveCreate: (value: { ok: true; id: number }) => void = () => {};
    createPoi.mockReturnValue(
      new Promise<{ ok: true; id: number }>((resolve) => {
        resolveCreate = resolve;
      })
    );
    deletePoi.mockResolvedValue(undefined);

    const { result } = await renderLoaded();

    let createdId = "";
    act(() => {
      createdId = result.current.addPOI("Tavern", 10, 20, "food-drink").id;
    });

    act(() => {
      result.current.deletePOI(createdId);
    });

    // Nothing deleted yet: the create has not produced an id.
    expect(deletePoi).not.toHaveBeenCalled();

    await settle(() => {
      resolveCreate({ ok: true, id: 99 });
    });

    await waitFor(() => expect(deletePoi).toHaveBeenCalledWith(99));
    expect(result.current.pois).toEqual([]);
  });

  it("restores a deleted POI when the delete fails", async () => {
    fetchPlaceChildren.mockResolvedValue([storedRow]);
    deletePoi.mockRejectedValue(new Error("database down"));

    const { result } = await renderLoaded();

    await settle(() => {
      result.current.deletePOI("7");
    });

    expect(result.current.pois).toHaveLength(1);
    expect(notifyError).toHaveBeenCalledWith("poiDeleteFailed");
  });

  it("un-places a POI by its real id, taking its marker off the map", async () => {
    fetchPlaceChildren.mockResolvedValue([storedRow]);
    unplaceLandmark.mockResolvedValue({ ok: true });

    const { result } = await renderLoaded();

    await settle(() => {
      void result.current.unplacePOI("7");
    });

    // Gone from the map, exactly like a delete — and still a row in the
    // database, which is the whole difference (SPEC-017 T10).
    expect(result.current.pois).toEqual([]);
    expect(unplaceLandmark).toHaveBeenCalledWith({ id: 7 });
    expect(deletePoi).not.toHaveBeenCalled();
  });

  it("un-places a POI created in the same session, which has no numeric id of its own", async () => {
    createPoi.mockResolvedValue({ ok: true, id: 42 });
    unplaceLandmark.mockResolvedValue({ ok: true });

    const { result } = await renderLoaded();

    let createdId = "";
    await settle(() => {
      createdId = result.current.addPOI("Tavern", 10, 20, "food-drink").id;
    });

    await settle(() => {
      void result.current.unplacePOI(createdId);
    });

    // `addPOI` never swaps the client id for the server's, so `createdId`
    // is something like `poi-3f2a` — `Number()` on it is `NaN`, and this
    // mapping is the only thing that knows the row's real id. An e2e is
    // what caught the version of this that lived in `WorldMap` and did the
    // conversion by hand.
    expect(createdId).not.toMatch(/^\d+$/);
    expect(unplaceLandmark).toHaveBeenCalledWith({ id: 42 });
  });

  it("puts the marker back when the un-place is refused, not only when it throws", async () => {
    fetchPlaceChildren.mockResolvedValue([storedRow]);
    // A refusal is a resolved `MutationResult`, not an exception — but the
    // row still has its position, so the map has to show it again.
    unplaceLandmark.mockResolvedValue({ ok: false, errors: {} });

    const { result } = await renderLoaded();

    await settle(() => {
      void result.current.unplacePOI("7");
    });

    expect(result.current.pois).toHaveLength(1);
    expect(notifyError).toHaveBeenCalledWith("placeUnplaceFailed");
  });

  it("reverts an edit the server rejects", async () => {
    fetchPlaceChildren.mockResolvedValue([storedRow]);
    updatePoi.mockResolvedValue({
      ok: false,
      errors: { title: ["Too short"] },
    });

    const { result } = await renderLoaded();

    await settle(() => {
      result.current.updatePOI("7", { title: "Renamed" });
    });

    expect(result.current.pois[0]?.title).toBe("Tavern");
    expect(notifyError).toHaveBeenCalledWith("poiSaveFailed");
  });

  it("keeps an edit the server accepts", async () => {
    fetchPlaceChildren.mockResolvedValue([storedRow]);
    updatePoi.mockResolvedValue({ ok: true });

    const { result } = await renderLoaded();

    await settle(() => {
      result.current.updatePOI("7", { title: "Renamed" });
    });

    expect(result.current.pois[0]?.title).toBe("Renamed");
    expect(updatePoi).toHaveBeenCalledWith({ id: 7, title: "Renamed" });
    expect(notifyError).not.toHaveBeenCalled();
  });
});

describe("usePOIManager — marker drag (TD-71, SPEC-005 §5.B)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dragendHandlers.clear();
    clickHandlers.clear();
    fetchPlaceChildren.mockResolvedValue([storedRow]);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the marker as draggable", async () => {
    await renderLoaded();

    await waitFor(() => expect(marker).toHaveBeenCalled());
    const options = marker.mock.calls[0]?.[1] as { draggable?: boolean };
    expect(options.draggable).toBe(true);
  });

  // SPEC-022 T7: moving a landmark is the DM's.
  it("renders the marker fixed on a player's read-only map", async () => {
    const rendered = renderHook(
      () => usePOIManager(PARENT_ID, undefined, true),
      { wrapper: MapProvider }
    );
    await waitFor(() => expect(rendered.result.current.isLoading).toBe(false));

    await waitFor(() => expect(marker).toHaveBeenCalled());
    const options = marker.mock.calls[0]?.[1] as { draggable?: boolean };
    expect(options.draggable).toBe(false);
  });

  it("repositions the POI when the marker's dragend fires", async () => {
    updatePoi.mockResolvedValue({ ok: true });
    const { result } = await renderLoaded();
    await waitFor(() => expect(dragendHandlers.size).toBe(1));

    await settle(() => {
      dragendHandlers.values().next().value?.();
    });

    expect(result.current.pois[0]).toMatchObject({ lat: 99, lng: 88 });
    expect(updatePoi).toHaveBeenCalledWith({ id: 7, lat: 99, lng: 88 });
    expect(notifyError).not.toHaveBeenCalled();
  });

  it("reverts and notifies when the server rejects the drag", async () => {
    updatePoi.mockResolvedValue({ ok: false });
    const { result } = await renderLoaded();
    await waitFor(() => expect(dragendHandlers.size).toBe(1));

    await settle(() => {
      dragendHandlers.values().next().value?.();
    });

    expect(result.current.pois[0]).toMatchObject({
      lat: storedRow.lat,
      lng: storedRow.lng,
    });
    expect(notifyError).toHaveBeenCalledWith("poiSaveFailed");
  });
});

describe("usePOIManager — landmark click (SPEC-016 T7)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dragendHandlers.clear();
    clickHandlers.clear();
    keydownHandlers.clear();
    markerElements.clear();
    fetchPlaceChildren.mockResolvedValue([storedRow]);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("does not bind a native Leaflet popup — the place popover supersedes it", async () => {
    await renderLoaded();

    await waitFor(() => expect(marker).toHaveBeenCalled());
    const instance = markerAddTo.mock.results[0]?.value as {
      bindPopup: ReturnType<typeof vi.fn>;
    };
    expect(instance.bindPopup).not.toHaveBeenCalled();
  });

  it("tags the marker with the landmark's client key, for the selection (SPEC-035 §5.6)", async () => {
    await renderLoaded();

    await waitFor(() => expect(marker).toHaveBeenCalled());
    const instance = markerAddTo.mock.results[0]?.value as {
      getElement: () => Element | undefined;
    };
    expect(instance.getElement()?.getAttribute("data-map-key")).toBe(
      "landmark-7"
    );
  });

  it("calls onPOIClick with the clicked POI", async () => {
    const onPOIClick = vi.fn();
    await renderLoadedWithClick(onPOIClick);
    await waitFor(() => expect(clickHandlers.size).toBe(1));

    act(() => {
      clickHandlers.values().next().value?.();
    });

    expect(onPOIClick).toHaveBeenCalledTimes(1);
    // A loaded POI's client id *is* its stringified database id, so the two
    // arguments agree here. They stop agreeing the moment the landmark was
    // created in this session — the case the TD-108 test below covers.
    expect(onPOIClick).toHaveBeenCalledWith(
      expect.objectContaining({ id: "7", title: "Tavern" }),
      7
    );
  });

  it("suppresses the synthetic click Leaflet fires right after a drag, but not a later genuine one", async () => {
    updatePoi.mockResolvedValue({ ok: true });
    const onPOIClick = vi.fn();
    await renderLoadedWithClick(onPOIClick);
    await waitFor(() => {
      expect(dragendHandlers.size).toBe(1);
      expect(clickHandlers.size).toBe(1);
    });

    // Same tick as `dragend` — mirrors the synthetic post-drag click
    // Leaflet fires synchronously, which the guard exists to swallow.
    act(() => {
      dragendHandlers.values().next().value?.();
      clickHandlers.values().next().value?.();
    });
    expect(onPOIClick).not.toHaveBeenCalled();

    // The guard's own `setTimeout(..., 0)` gets a turn to run — the same
    // real-timer flush `PlacePopover.test.tsx` uses for its own
    // delayed-listener setup.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    act(() => {
      clickHandlers.values().next().value?.();
    });
    expect(onPOIClick).toHaveBeenCalledTimes(1);
  });

  it("names the marker and opens the popover on Enter, like a click (TD-133)", async () => {
    const onPOIClick = vi.fn();
    await renderLoadedWithClick(onPOIClick);
    await waitFor(() => expect(keydownHandlers.size).toBe(1));
    const [instance, keydown] = [...keydownHandlers.entries()][0]!;

    expect(markerElements.get(instance)?.getAttribute("aria-label")).toBe(
      "Tavern"
    );
    expect(marker).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ keyboard: true })
    );

    act(() => {
      keydown({ originalEvent: new KeyboardEvent("keydown", { key: "a" }) });
    });
    expect(onPOIClick).not.toHaveBeenCalled();

    act(() => {
      keydown({
        originalEvent: new KeyboardEvent("keydown", { key: "Enter" }),
      });
    });
    expect(onPOIClick).toHaveBeenCalledWith(
      expect.objectContaining({ id: "7", title: "Tavern" }),
      7,
      markerElements.get(instance)
    );
  });

  it("keeps the server-id guard on the keyboard path (TD-133)", async () => {
    fetchPlaceChildren.mockResolvedValue([]);
    createPoi.mockReturnValue(new Promise(() => {}));
    const onPOIClick = vi.fn();
    const { result } = await renderLoadedWithClick(onPOIClick);

    act(() => {
      result.current.addPOI("Tavern", 10, 20, "food-drink");
    });
    await waitFor(() => expect(keydownHandlers.size).toBe(1));

    act(() => {
      keydownHandlers
        .values()
        .next()
        .value?.({
          originalEvent: new KeyboardEvent("keydown", { key: " " }),
        });
    });

    expect(onPOIClick).not.toHaveBeenCalled();
  });

  it("does not call onPOIClick for a POI whose create hasn't resolved a database id yet", async () => {
    fetchPlaceChildren.mockResolvedValue([]);
    createPoi.mockReturnValue(new Promise(() => {}));
    const onPOIClick = vi.fn();
    const { result } = await renderLoadedWithClick(onPOIClick);

    act(() => {
      result.current.addPOI("Tavern", 10, 20, "food-drink");
    });
    await waitFor(() => expect(clickHandlers.size).toBe(1));

    act(() => {
      clickHandlers.values().next().value?.();
    });

    expect(onPOIClick).not.toHaveBeenCalled();
  });

  /**
   * TD-108 — the same window seen from the other side. The test above covers
   * the create still being in flight, where refusing the click is right:
   * there is no row to address yet. Once the create resolves there is one,
   * and `serverIdsRef` knows its id — but `POI.id` is still the client key
   * `addPOI` deliberately never swaps (note 1). So the id the popover needs
   * cannot be read off the POI it is handed, and the hook that owns the
   * mapping hands it over alongside rather than leaving the caller to
   * convert a string that is not a number.
   */
  it("hands the click the row's own id once the create resolves, not the client key", async () => {
    fetchPlaceChildren.mockResolvedValue([]);
    createPoi.mockResolvedValue({ ok: true, id: 4242 });
    const onPOIClick = vi.fn();
    const { result } = await renderLoadedWithClick(onPOIClick);

    let created: { id: string } | undefined;
    await settle(() => {
      created = result.current.addPOI("Tavern", 10, 20, "food-drink");
    });
    await waitFor(() => expect(clickHandlers.size).toBe(1));

    act(() => {
      clickHandlers.values().next().value?.();
    });

    expect(created?.id).not.toMatch(/^\d+$/);
    expect(onPOIClick).toHaveBeenCalledWith(
      expect.objectContaining({ id: created?.id }),
      4242
    );
  });
});

// TD-111: CI caught a POI vanishing from the list right after "Place added
// successfully" — its create had succeeded. The map fires several loads while
// it starts up, and Next sends a client's Server Actions one at a time, so a
// load issued before the create reached the server first, came back without
// the new row, and replaced the whole list. Each test here holds a load in
// flight, makes a local write, then lets the load land.
describe("usePOIManager — a load that a local write overtook (TD-111)", () => {
  function deferred<T>() {
    let resolve!: (value: T) => void;
    const promise = new Promise<T>((r) => {
      resolve = r;
    });
    return { promise, resolve };
  }

  beforeEach(() => {
    vi.clearAllMocks();
    fetchPlaceChildren.mockResolvedValue([]);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // Not `async`: returning the reload's promise from an async function would
  // make the caller's `await` wait for the very load this test holds open.
  function startSlowLoad(
    result: { current: ReturnType<typeof usePOIManager> },
    load: Promise<PlaceChild[]>
  ) {
    fetchPlaceChildren.mockReturnValueOnce(load);
    let reload!: Promise<void>;
    act(() => {
      reload = result.current.reloadPOIs();
    });
    return { reload };
  }

  it("keeps a POI added while the load was in flight", async () => {
    createPoi.mockResolvedValue({ ok: true, id: 42 });
    const { result } = await renderLoaded();
    const load = deferred<PlaceChild[]>();
    const { reload } = startSlowLoad(result, load.promise);

    await settle(() => {
      result.current.addPOI("Tavern", 10, 20, "food-drink");
    });
    await act(async () => {
      load.resolve([]);
      await reload;
    });

    expect(result.current.pois.map((poi) => poi.title)).toEqual(["Tavern"]);
  });

  it("does not show a POI twice when the load already saw its create", async () => {
    createPoi.mockResolvedValue({ ok: true, id: 42 });
    const { result } = await renderLoaded();
    const load = deferred<PlaceChild[]>();
    const { reload } = startSlowLoad(result, load.promise);

    await settle(() => {
      result.current.addPOI("Tavern", 10, 20, "food-drink");
    });
    await act(async () => {
      load.resolve([{ ...storedRow, id: 42 }]);
      await reload;
    });

    expect(result.current.pois).toHaveLength(1);
  });

  it("keeps a move made while the load was in flight", async () => {
    fetchPlaceChildren.mockResolvedValue([storedRow]);
    updatePoi.mockResolvedValue({ ok: true });
    const { result } = await renderLoaded();
    const load = deferred<PlaceChild[]>();
    const { reload } = startSlowLoad(result, load.promise);

    await settle(() => {
      result.current.updatePOI("7", { lat: 50, lng: 60 });
    });
    await act(async () => {
      load.resolve([storedRow]);
      await reload;
    });

    expect(result.current.pois[0]).toMatchObject({ lat: 50, lng: 60 });
  });

  it("does not bring back a POI deleted while the load was in flight", async () => {
    fetchPlaceChildren.mockResolvedValue([storedRow]);
    deletePoi.mockResolvedValue(undefined);
    const { result } = await renderLoaded();
    const load = deferred<PlaceChild[]>();
    const { reload } = startSlowLoad(result, load.promise);

    await settle(() => {
      result.current.deletePOI("7");
    });
    await act(async () => {
      load.resolve([storedRow]);
      await reload;
    });

    expect(result.current.pois).toEqual([]);
    expect(deletePoi).toHaveBeenCalledWith(7);
  });

  it("still lets a load replace what no write touched since it began", async () => {
    fetchPlaceChildren.mockResolvedValue([storedRow]);
    const { result } = await renderLoaded();
    const load = deferred<PlaceChild[]>();
    const { reload } = startSlowLoad(result, load.promise);

    await act(async () => {
      load.resolve([{ ...storedRow, title: "Renamed elsewhere" }]);
      await reload;
    });

    expect(result.current.pois.map((poi) => poi.title)).toEqual([
      "Renamed elsewhere",
    ]);
  });
});
