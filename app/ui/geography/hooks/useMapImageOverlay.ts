"use client";

import { useEffect, useState } from "react";
import { useLeafletMap } from "@/app/modules/maps/hooks/useLeafletMap";
import isValidString from "@/app/lib/utils/validators/isValidString";
import {
  computeImageBounds,
  computeMinZoom,
} from "@/app/modules/maps/lib/utils/placeMapView";

/**
 * Loads the place's map image as a Leaflet image overlay and frames the map
 * around it (TD-81/TD-87/TD-121) — extracted from `WorldMap` (TD-127).
 *
 * Returns the two values the rest of `WorldMap` reads back from the loaded
 * image: the bounds actually framing the map, and the image's natural size.
 * `runWithoutClosing` is `useMapContextMenu`'s — every view change here runs
 * inside it so it can never close a context menu the DM has open.
 */
export function useMapImageOverlay({
  mapUrl,
  bounds,
  initialView,
  initialZoom,
  runWithoutClosing,
}: {
  mapUrl: string;
  bounds: L.LatLngBoundsExpression;
  initialView: L.LatLngExpression;
  initialZoom: number;
  runWithoutClosing: (fn: () => void) => void;
}): {
  effectiveBounds: L.LatLngBoundsExpression;
  imageSize: { width: number; height: number } | null;
} {
  const map = useLeafletMap();
  const [currentImage, setCurrentImage] = useState<L.ImageOverlay | null>(null);
  // The bounds actually framing the map right now — starts as the
  // stored/default `bounds` prop and is corrected once the loaded image
  // reports its real pixel dimensions (TD-81/TD-87). Kept in state, not
  // derived inline, because both of `WorldMap`'s `useDrawArea` instances need the
  // corrected value too: clamping a drawn rectangle to the old default
  // square while the visible image is a different aspect ratio would let
  // the DM draw outside what the map actually shows.
  const [effectiveBounds, setEffectiveBounds] =
    useState<L.LatLngBoundsExpression>(bounds);
  // The loaded image's natural pixel size (SPEC-015 T5) — `null` until the
  // browser reports it, and reset on every map change, so the grid panel's
  // derived height renders as `—` rather than a number computed from a
  // previous map's aspect ratio.
  const [imageSize, setImageSize] = useState<{
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    // A blank `mapUrl` is a legitimate state now (SPEC-007 T1) — a
    // positioned place that has never been given a map of its own renders
    // as empty ground with `MapUploadControl` on it, not an error.
    if (!isValidString(mapUrl)) return;

    let cancelled = false;
    // The loaded image's bounds, once known — what a resize re-fills to.
    let loadedBounds: L.LatLngBoundsExpression | null = null;
    let resizeObserver: ResizeObserver | null = null;

    // The dynamic `import()` is the only genuinely async step; everything
    // that follows (building the overlay, committing state) runs in this
    // `.then()` callback rather than after an `await` inside an async
    // function passed straight to the effect — the shape the React Compiler
    // lint rule can actually see through (TD-64).
    import("leaflet")
      .then((L) => {
        if (cancelled) return;

        // Remove existing image overlay if present
        if (currentImage && map) {
          currentImage.remove();
          setCurrentImage(null);
        }

        // The previous map's dimensions say nothing about this one —
        // unknown again until the new image reports its own (SPEC-015 T5).
        setImageSize(null);

        // Framed with the stored/default bounds and hidden (opacity 0)
        // until the image itself reports its real pixel dimensions
        // (TD-81) — the stored `mapBounds` is a hardcoded square today
        // (nothing writes it yet, see the module doc comment in
        // `placeMapView.ts`), so painting it before correction would
        // stretch a non-square image on one axis for however long the
        // fetch takes.
        const image = L.imageOverlay(mapUrl, bounds, { opacity: 0 });

        if (map) {
          // Frame the map, *then* restrict it to `limit` (TD-153).
          //
          // `setMaxBounds` is not only a setting: on a loaded map it pulls
          // the current centre inside the new bounds at once, with an
          // *animated* pan — and the map is still at whatever view the
          // previous image (or the construction-time default) left it at,
          // which is outside them. Calling it before the view change started
          // a ~250ms slide that the non-animated `setView`/`fitBounds` after
          // it could not cancel: that call stops the slide, the stop fires
          // `moveend`, and the `moveend` hook `setMaxBounds` had installed
          // re-enforced the bounds from the same stale centre — a second
          // slide, started after the reset it was meant to follow. The pane
          // drifted ~380px down and back for ~500ms on every load, and a
          // right-click inside that window landed on a moving map (TD-152).
          //
          // So the old restriction is lifted first (empty bounds clear it,
          // and remove its `moveend` hook), the view is set unrestricted —
          // which also stops `setView` clamping the new framing against the
          // *previous* image's bounds — and the new bounds go on last, when
          // the centre is already inside them and there is nothing to pan.
          const frameThenRestrict = (
            limit: L.LatLngBoundsExpression,
            frame: () => void
          ) => {
            map.setMaxBounds(L.latLngBounds([]));
            frame();
            map.setMaxBounds(limit);
          };

          // Frames the loaded image so it *fills* the map's area — "cover",
          // not "contain" (2026-12-11, the DM: the map opened too small).
          // `getBoundsZoom(b, true)` is the zoom at which the image covers
          // the container on both axes, so no blank band shows on either
          // side; the plain `getBoundsZoom(b)` (the whole image visible) is
          // kept as the floor, so zooming out to see all of it still works.
          // `WorldMap` gives the map `zoomSnap: 0`, so the cover zoom is
          // exact instead of rounded up to a whole level.
          //
          // TD-87 still holds: the floor sits strictly below the opening
          // zoom (`computeMinZoom`). TD-121: the container is re-measured
          // right before it is read. TD-153: the bounds go on after the
          // view. Wrapped in `runWithoutClosing`, and `animate: false`, for
          // the same context-menu reason as the interim framing below — the
          // image's `load` (and a resize) can land while a menu is open.
          const fillWith = (fitted: L.LatLngBoundsExpression) => {
            const [[south, west], [north, east]] = fitted as [
              L.LatLngTuple,
              L.LatLngTuple,
            ];
            runWithoutClosing(() => {
              map.setMinZoom(-Infinity);
              map.invalidateSize({ animate: false });
              const fitZoom = map.getBoundsZoom(fitted);
              const coverZoom = map.getBoundsZoom(fitted, true);
              frameThenRestrict(fitted, () => {
                map.setView(
                  [(south + north) / 2, (west + east) / 2],
                  coverZoom,
                  { animate: false }
                );
                // The floor goes on only *after* the view. Leaflet's
                // `setMinZoom` zooms a map that sits below the new floor up
                // to it, with an *animated* `setZoom` deferred to the next
                // frame — and the interim framing leaves the map at the
                // stored zoom (-2 by default), below it. That deferred zoom
                // landed after this `setView` and won, so the map opened at
                // the floor (one step below the fit, TD-87's headroom): the
                // image at about half the area, the DM's "too small" report.
                map.setMinZoom(computeMinZoom(fitZoom, coverZoom));
              });
            });
          };

          // Re-fill when the map's area changes size (window resize,
          // sidebar, fullscreen) — Leaflet only tracks the window, and the
          // fill is only right for the size it was measured at. Inert until
          // the image has loaded, and on the observer's first callback,
          // which only reports the size the map already has.
          if (typeof ResizeObserver !== "undefined") {
            const container = map.getContainer();
            let lastSize = `${container.clientWidth}x${container.clientHeight}`;
            resizeObserver = new ResizeObserver(() => {
              const size = `${container.clientWidth}x${container.clientHeight}`;
              if (size === lastSize) return;
              lastSize = size;
              if (loadedBounds) fillWith(loadedBounds);
            });
            resizeObserver.observe(container);
          }

          image.addTo(map);
          setCurrentImage(image);
          setEffectiveBounds(bounds);

          // Interim framing before the image's own dimensions are known —
          // the same stored/default view this component has always opened
          // with. Corrected below once the image reports its real size.
          //
          // TD-87: the floor must be measured, not pinned to a constant —
          // `getBoundsZoom` reports the zoom at which the image fills the
          // container, but it clamps its own answer to whatever
          // minZoom/maxZoom the map *currently* has (`LeafletMap`'s
          // tile-map default of 3 the very first time this effect runs, or
          // a previous render's own computed floor on any later one), so
          // the floor is loosened first or the "fit" would just echo the
          // old floor back unchanged.
          //
          // `setView` fires Leaflet's `zoomstart` whenever it changes the
          // zoom — wrapped in `runWithoutClosing` so it can never be mistaken
          // for the DM zooming the map and close a context menu that happens
          // to be open (unlikely for this interim call, which runs at mount,
          // but the corrective re-fit below is exactly this situation and the
          // two are kept consistent).
          runWithoutClosing(() => {
            map.setMinZoom(-Infinity);
            // TD-121: `LeafletMap`'s own `invalidateSize` (its mount effect)
            // runs on a `requestAnimationFrame` + 100ms delay "to ensure
            // proper tile rendering" — a vendored, generic reason that has
            // nothing to do with *this* framing. `getBoundsZoom` below reads
            // Leaflet's cached container size, and if that timer hasn't
            // fired yet the cache still reflects whatever size the
            // container had (or hadn't finished laying out to) at
            // construction — every DM's actual report of this bug ("the
            // image took about half the canvas") is that stale-cache race,
            // not a wrong padding value. Forcing a fresh measurement here,
            // right before it's read, makes the fit correct regardless of
            // whether that other timer has fired yet.
            map.invalidateSize({ animate: false });
            const minZoom = computeMinZoom(
              map.getBoundsZoom(bounds),
              initialZoom
            );
            map.setMinZoom(minZoom);
            map.setMaxZoom(10);
            // `animate: false`, and not only because an animated initial
            // framing is pointless: `runWithoutClosing`'s suppression window
            // is synchronous, and Leaflet defers an *animated* zoom's
            // `zoomstart` into a `requestAnimFrame` (`_tryAnimatedZoom`) —
            // outside the window, where it would close a context menu the DM
            // has meanwhile opened. With `animate: false` the whole view
            // change, `zoomstart` included, runs inside the suppression.
            //
            // The *pan* a `setMaxBounds` makes is TD-153's, and is why the
            // bounds go on after the view — see `frameThenRestrict`.
            frameThenRestrict(bounds, () => {
              map.setView(initialView, initialZoom, { animate: false });
            });
          });

          image.once("load", () => {
            if (cancelled) return;

            const element = image.getElement();
            const naturalWidth = element?.naturalWidth;
            const naturalHeight = element?.naturalHeight;
            // A broken/undecodable image has no natural size to frame
            // against — fall back to the stored/default bounds rather than
            // computing nonsense from zeros.
            const fittedBounds =
              naturalWidth && naturalHeight
                ? computeImageBounds(naturalWidth, naturalHeight)
                : bounds;
            // Same guard as above: a broken image keeps the aspect ratio
            // unknown, so the grid panel's derived height stays `—`.
            setImageSize(
              naturalWidth && naturalHeight
                ? { width: naturalWidth, height: naturalHeight }
                : null
            );

            // `ImageOverlay.setBounds` requires an actual `L.LatLngBounds`
            // instance, unlike the constructor and `Map.fitBounds`/
            // `setMaxBounds`, which accept the plain tuple form directly —
            // `fittedBounds` is always that plain 2-corner tuple in
            // practice (from `computeImageBounds` or the stored/default
            // `bounds` prop, never an existing `LatLngBounds` instance).
            const [southWest, northEast] = fittedBounds as [
              L.LatLngTuple,
              L.LatLngTuple,
            ];
            image.setBounds(L.latLngBounds(southWest, northEast));
            image.setOpacity(1);
            setEffectiveBounds(fittedBounds);
            loadedBounds = fittedBounds;

            fillWith(fittedBounds);
          });
        }
      })
      .catch((error: unknown) => {
        console.error("Failed to initialize map image:", error);
      });

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
    };
    // `currentImage` is read (to remove the previous overlay) and set by this
    // effect; adding it to the dependency list would re-run the effect every
    // time it sets that state, reloading the same map image in an infinite
    // loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- currentImage intentionally omitted to prevent infinite loop
  }, [map, mapUrl]);

  return { effectiveBounds, imageSize };
}
