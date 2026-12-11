import * as L from "leaflet";
import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { computeImageBounds } from "@/app/modules/maps/lib/utils/placeMapView";

// TD-153, against real Leaflet: `useMapImageOverlay.test.ts` mocks the map, so
// it cannot see what Leaflet itself does when the bounds are applied. A
// `setMaxBounds` on a loaded map pans the centre inside the new bounds with an
// *animated* `panBy`; called before the view change, that slide started from a
// stale centre and could not be cancelled, so the map drifted ~380px down and
// back on every load. The container's size is faked because jsdom has no
// layout and Leaflet only animates a pan that fits in the container.
//
// `setView(…, { animate: false })` still goes through `panBy`, with
// `animate: false`; what must never happen is a `panBy` that animates.

let realMap: L.Map;
vi.mock("@/app/modules/maps/hooks/useLeafletMap", () => ({
  useLeafletMap: () => realMap,
}));

import { useMapImageOverlay } from "./useMapImageOverlay";

const bounds: L.LatLngBoundsExpression = [
  [0, 0],
  [1000, 1000],
];

let container: HTMLDivElement;

// Mutable, so a test can resize the "container" (jsdom has no layout).
let containerSize = { width: 800, height: 600 };

function sizedContainer(): HTMLDivElement {
  const element = document.createElement("div");
  Object.defineProperty(element, "clientWidth", {
    get: () => containerSize.width,
  });
  Object.defineProperty(element, "clientHeight", {
    get: () => containerSize.height,
  });
  document.body.appendChild(element);
  return element;
}

function watchAnimatedPans(map: L.Map): () => unknown[] {
  const spy = vi.spyOn(map, "panBy");
  return () =>
    spy.mock.calls.filter(([, options]) => options?.animate !== false);
}

function mountHook() {
  return renderHook(() =>
    useMapImageOverlay({
      mapUrl: "/maps/world.png",
      bounds,
      initialView: [500, 500],
      initialZoom: 0,
      runWithoutClosing: (fn) => fn(),
    })
  );
}

describe("useMapImageOverlay framing (TD-153)", () => {
  let animatedPans: () => unknown[];

  beforeEach(() => {
    containerSize = { width: 800, height: 600 };
    container = sizedContainer();
    // `LeafletMap`'s construction-time view: nowhere near the image's bounds.
    realMap = L.map(container, {
      center: [0, 0],
      zoom: 0,
      crs: L.CRS.Simple,
    });
    animatedPans = watchAnimatedPans(realMap);
  });

  afterEach(() => {
    realMap.remove();
    container.remove();
  });

  it("frames the stored view without panning toward the new bounds", async () => {
    mountHook();

    await waitFor(() =>
      expect(realMap.options.maxBounds).toBeInstanceOf(L.LatLngBounds)
    );

    expect(animatedPans()).toEqual([]);
    expect(realMap.getCenter().lat).toBeCloseTo(500);
    expect(realMap.getCenter().lng).toBeCloseTo(500);
  });

  it("re-fits to the loaded image without panning", async () => {
    mountHook();
    await waitFor(() =>
      expect(realMap.options.maxBounds).toBeInstanceOf(L.LatLngBounds)
    );

    const image = container.querySelector("img.leaflet-image-layer");
    if (!image) throw new Error("the image overlay was not added");
    Object.defineProperty(image, "naturalWidth", { value: 2000 });
    Object.defineProperty(image, "naturalHeight", { value: 1000 });
    image.dispatchEvent(new Event("load"));

    const [southWest, northEast] = computeImageBounds(2000, 1000) as [
      L.LatLngTuple,
      L.LatLngTuple,
    ];
    const fitted = L.latLngBounds(southWest, northEast);
    await waitFor(() => {
      const limit = realMap.options.maxBounds;
      expect(limit instanceof L.LatLngBounds && limit.equals(fitted)).toBe(
        true
      );
    });

    expect(animatedPans()).toEqual([]);
    expect(realMap.getCenter().lat).toBeCloseTo(fitted.getCenter().lat);
    expect(realMap.getCenter().lng).toBeCloseTo(fitted.getCenter().lng);
  });
});

// 2026-12-11: the map opened "too small" — framed to show the whole image
// (contain), which leaves blank bands on two sides whenever the image's
// aspect ratio differs from the area's. It now opens filling the area.
describe("useMapImageOverlay fills the map's area (cover)", () => {
  let resizeCallback: (() => void) | undefined;
  let animatedPans: () => unknown[];

  beforeEach(() => {
    // Leaflet ignores `zoomSnap` without CSS 3D (`Browser.any3d`), which
    // jsdom lacks, and snaps every zoom to a whole level — so these sizes
    // are picked to make the cover zoom a whole level and the old "whole
    // image" fit a different one. (`WorldMap`'s `zoomSnap: 0` makes the
    // cover zoom exact in a real browser.)
    containerSize = { width: 1000, height: 400 };
    container = sizedContainer();
    realMap = L.map(container, {
      center: [0, 0],
      zoom: 0,
      crs: L.CRS.Simple,
      zoomSnap: 0,
    });
    animatedPans = watchAnimatedPans(realMap);
    resizeCallback = undefined;
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          resizeCallback = callback;
        }
        observe() {}
        disconnect() {}
      }
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    realMap.remove();
    container.remove();
  });

  async function loadImage(width: number, height: number) {
    mountHook();
    await waitFor(() =>
      expect(realMap.options.maxBounds).toBeInstanceOf(L.LatLngBounds)
    );
    const image = container.querySelector("img.leaflet-image-layer");
    if (!image) throw new Error("the image overlay was not added");
    Object.defineProperty(image, "naturalWidth", { value: width });
    Object.defineProperty(image, "naturalHeight", { value: height });
    image.dispatchEvent(new Event("load"));
    const [southWest, northEast] = computeImageBounds(width, height) as [
      L.LatLngTuple,
      L.LatLngTuple,
    ];
    const fitted = L.latLngBounds(southWest, northEast);
    await waitFor(() => {
      const limit = realMap.options.maxBounds;
      expect(limit instanceof L.LatLngBounds && limit.equals(fitted)).toBe(
        true
      );
    });
    return fitted;
  }

  // The visible area lies inside the image on both axes, and touches its
  // edges on one of them: no blank band, and not zoomed in further than
  // filling needs.
  function expectCovers(fitted: L.LatLngBounds) {
    const visible = realMap.getBounds();
    const slack = 1e-6;
    expect(visible.getSouth()).toBeGreaterThanOrEqual(-slack);
    expect(visible.getWest()).toBeGreaterThanOrEqual(-slack);
    expect(visible.getNorth()).toBeLessThanOrEqual(fitted.getNorth() + slack);
    expect(visible.getEast()).toBeLessThanOrEqual(fitted.getEast() + slack);
    const fillsWidth =
      Math.abs(visible.getEast() - visible.getWest() - fitted.getEast()) < 1e-3;
    const fillsHeight =
      Math.abs(visible.getNorth() - visible.getSouth() - fitted.getNorth()) <
      1e-3;
    expect(fillsWidth || fillsHeight).toBe(true);
  }

  it("opens a wide image filling the area, with no band above or below", async () => {
    // 2000×1000 in 1000×400: cover is zoom -1 (the width fills); the whole
    // image would need -1.32, i.e. -2 with bands above and below.
    const fitted = await loadImage(2000, 1000);

    expectCovers(fitted);
    // Still room to zoom out and see the whole image (TD-87).
    expect(realMap.getMinZoom()).toBeLessThan(realMap.getZoom());
  });

  it("opens a tall image filling the area, with no band at the sides", async () => {
    containerSize = { width: 500, height: 600 };
    const fitted = await loadImage(1000, 3000);

    expectCovers(fitted);
  });

  it("fills the area again when it changes size", async () => {
    const fitted = await loadImage(2000, 1000);
    const openZoom = realMap.getZoom();

    // Twice as wide: cover becomes zoom 0.
    containerSize = { width: 2000, height: 400 };
    resizeCallback?.();

    expectCovers(fitted);
    expect(realMap.getZoom()).toBeGreaterThan(openZoom);
    expect(animatedPans()).toEqual([]);
  });
});
