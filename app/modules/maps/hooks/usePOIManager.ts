"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import {
  landmarkMapKey,
  tagMapLayer,
} from "@/app/modules/maps/lib/utils/selectedLayer";
import { useLeafletMap } from "./useLeafletMap";
import type {
  POI,
  POIGeoJSON,
  POICategory,
} from "@/app/modules/maps/types/poi";
import {
  getCategoryMarkerBgClass,
  isPOICategory,
} from "@/app/modules/maps/constants/poi-categories";
import {
  makeKeyboardActivatable,
  type FocusReturnTarget,
} from "@/app/modules/maps/lib/utils/keyboardActivation";
import { notifyError } from "@/app/lib/notifications/notify";
import fetchPlaceChildren from "@/app/lib/data/maps/fetchPlaceChildren";
import createPoi from "@/app/lib/data/maps/createPoi";
import updatePoiAction from "@/app/lib/data/maps/updatePoi";
import deletePoiAction from "@/app/lib/data/maps/deletePoi";
import unplaceLandmarkAction from "@/app/lib/data/maps/unplaceLandmark";
import type PlaceChild from "@/app/lib/definitions/interfaces/maps/PlaceChild";
import type { Marker } from "leaflet";

/**
 * Maps a persisted, positioned `kind: "poi"` child to the client shape: a
 * stable client key, and epoch milliseconds instead of `Date` (which is
 * what the panel and the GeoJSON export have always worked in). Takes the
 * narrowed shape `loadPOIs` already filtered `fetchPlaceChildren`'s rows
 * down to — `lat`/`lng`/`category` are nullable on a `PlaceChild` in
 * general (a navigable `zone` child has none of them), but never for one
 * this hook decided is a POI.
 */
function toClientPOI(
  row: PlaceChild & { lat: number; lng: number; category: string },
  clientId: string,
  category: POICategory
): POI {
  return {
    id: clientId,
    title: row.title,
    description: row.description ?? undefined,
    lat: row.lat,
    lng: row.lng,
    category,
    createdAt: row.createdAt.getTime(),
    updatedAt: row.updatedAt.getTime(),
  };
}

/**
 * Hook for managing POIs (Points of Interest)
 *
 * Features:
 * - CRUD operations for POIs, persisted in Postgres via Server Actions
 * - Optimistic updates: the map reacts immediately, the write follows
 * - GeoJSON import/export
 * - Map marker rendering with category colors
 * - Proper cleanup on unmount
 * - `onPOIClick` (T7): a click on a marker opens the place popover, the same
 *   role `useNavigableChildren`'s `onPlaceClick` plays for zones. It receives
 *   the row's database id as a second argument — see note 1 for why the
 *   caller cannot derive it from the `POI` itself (TD-108).
 *

 * ## Persistence (TD-14 / SPEC-002)
 *
 * POIs used to live in `localStorage`. They are rows in Postgres now, global
 * to the instance rather than to a browser. Three details of that move are
 * load-bearing and easy to undo by accident:
 *
 * 1. **`POI.id` is a client key, not the database id.** It is generated here,
 *    once, and never reassigned — including when the row's real id comes back
 *    from `createPoi`. That id lives in `serverIdsRef`, keyed by the client
 *    id. Reassigning `POI.id` mid-flight was the obvious design, and it is
 *    the bug SPEC-002 §9 predicted: `markersRef` is keyed by that id, so a
 *    marker created under the temporary key is orphaned the moment the key
 *    changes — visible on the map, absent from the map used to remove it.
 *    A stable key removes the problem rather than managing it.
 *
 * 2. **Operations on one POI are serialised through `operationsRef`.** Adding
 *    a POI and deleting it before its create has landed is reachable by hand
 *    (add, then delete from the list), and the delete needs a server id that
 *    does not exist yet. Chaining each POI's work onto its own predecessor
 *    means the delete simply runs after the create, reads the id it
 *    deposited, and succeeds. No polling, no "please wait" state.
 *
 * 3. **`renderMarkers` is guarded by a generation counter.** It is async — it
 *    `await`s `import("leaflet")` per marker — and it clears every marker
 *    before rebuilding. Two overlapping runs would therefore interleave: the
 *    second clears `markersRef`, then the first finishes its loop and writes
 *    stale markers into it, leaving markers on the map that nothing tracks.
 *    Server round-trips make overlapping runs far likelier than
 *    `localStorage` ever did.
 *
 * @returns Object with POI management functions and state
 */
export function usePOIManager(
  parentId: number,
  // `returnFocusTo`: see `useNavigableChildren`'s `onPlaceClick` (TD-133).
  onPOIClick?: (
    poi: POI,
    serverId: number,
    returnFocusTo?: FocusReturnTarget
  ) => void,
  // SPEC-022 T7: a player's map. Landmarks are not draggable.
  readOnly: boolean = false
) {
  const map = useLeafletMap();
  const t = useTranslations("geography.errors");
  const [pois, setPOIs] = useState<POI[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const markersRef = useRef<Map<string, Marker>>(new Map());

  // The current POI list, readable synchronously. Every mutation writes here
  // and to React state together (see `commit`), so a handler can compute the
  // next list — and capture the previous one for rollback — without reading
  // stale state or doing work inside a state updater.
  const poisRef = useRef<POI[]>([]);

  // Client id -> database id. Populated when a create resolves, and read by
  // whatever update or delete was queued behind it.
  const serverIdsRef = useRef<Map<string, number>>(new Map());

  // Client id -> the tail of that POI's operation chain. See note 2 above.
  const operationsRef = useRef<Map<string, Promise<void>>>(new Map());

  // TD-111: a load's snapshot is read when its request reaches the server,
  // and Next sends one client's Server Actions one at a time — so a load
  // issued before a local write can come back without it, and used to replace
  // the whole list with that older picture (a just-added POI vanished, a move
  // snapped back, a delete came back). Every local write bumps `writeSeqRef`
  // and stamps the POI it touched; a load that lands keeps the local version
  // of anything stamped after it began, and takes the server's for the rest.
  const writeSeqRef = useRef(0);
  const lastWriteRef = useRef<Map<string, number>>(new Map());

  const renderGenerationRef = useRef(0);

  // Every `t(...)` call in this hook happens inside an async handler that
  // runs after the render that queued it, so the *latest* translator is the
  // right one to use — and reading it through a ref keeps `t` out of the
  // dependency arrays below. That matters: `useTranslations` is only
  // referentially stable because next-intl memoises it internally, and a
  // `t` in the mount effect's dependency chain turns any lapse in that
  // memoisation into an infinite load → render → load loop. Depending on
  // another library's memoisation for termination is not a bet worth taking.
  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
  });

  // Read from inside a Leaflet click handler created once per marker
  // (T7), the same reason `tRef` exists — `useNavigableChildren`'s own
  // `onPlaceClickRef` is the precedent this mirrors.
  const onPOIClickRef = useRef(onPOIClick);
  useEffect(() => {
    onPOIClickRef.current = onPOIClick;
  });

  /**
   * Applies a change to the POI list, keeping the ref and React state in
   * lockstep so the next synchronous caller sees it.
   */
  const commit = useCallback((updater: (current: POI[]) => POI[]) => {
    const next = updater(poisRef.current);
    poisRef.current = next;
    setPOIs(next);
  }, []);

  /** Stamps a local write on these POIs — see `writeSeqRef`. */
  const touch = useCallback((ids: readonly string[]) => {
    writeSeqRef.current += 1;
    for (const id of ids) lastWriteRef.current.set(id, writeSeqRef.current);
  }, []);

  /**
   * Queues work for one POI behind anything already queued for it.
   */
  const enqueue = useCallback((clientId: string, task: () => Promise<void>) => {
    const previous = operationsRef.current.get(clientId) ?? Promise.resolve();
    const next = previous.then(task).catch((error: unknown) => {
      // Each task handles its own failure; this is the net that keeps one
      // rejection from breaking the chain for every later operation.
      console.error("POI operation failed:", error);
    });
    operationsRef.current.set(clientId, next);
    // Returned so a caller can wait for its own write to land — SPEC-017
    // T10 needs it: the pool has to be re-read *after* the un-place, and
    // bumping a refetch token the moment the queue accepts the task reads
    // the database before it changed (caught by e2e, not by a unit test).
    return next;
  }, []);

  /**
   * Load this place's `kind: "poi"` children from the server (SPEC-004 M7).
   * `fetchPlaceChildren` can also return navigable `zone` siblings, but
   * those have no category and are rendered elsewhere (`useNavigableChildren`),
   * not managed here.
   */
  const loadPOIs = useCallback(async () => {
    const startedAt = writeSeqRef.current;
    try {
      const rows = await fetchPlaceChildren(parentId);

      const poiRows = rows.filter(
        (
          row
        ): row is typeof row & {
          lat: number;
          lng: number;
          category: string;
        } =>
          row.kind === "poi" &&
          row.lat !== null &&
          row.lng !== null &&
          row.category !== null
      );

      const loaded: POI[] = [];
      const serverIds = new Map<string, number>();

      for (const row of poiRows) {
        // The category column has no database-level enum, so a row can name
        // a category this build no longer knows. Discard it with a warning
        // rather than widening the type — the same call TD-02b made for a
        // hand-edited `localStorage` entry.
        if (!isPOICategory(row.category)) {
          console.warn("Discarding POI with an unknown category:", row.id);
          continue;
        }

        const clientId = String(row.id);
        serverIds.set(clientId, row.id);
        loaded.push(toClientPOI(row, clientId, row.category));
      }

      const touched = new Set<string>();
      for (const [id, seq] of lastWriteRef.current) {
        if (seq > startedAt) touched.add(id);
      }

      if (touched.size === 0) {
        serverIdsRef.current = serverIds;
        commit(() => loaded);
        return;
      }

      // Some POIs were written locally after this load began (TD-111).
      // Their mapping is kept, and so is the row it names: a POI created in
      // this session keeps its client key (note 1), so a snapshot read after
      // its create lists the same row again under the database id.
      const touchedRows = new Set<number>();
      for (const id of touched) {
        const serverId = serverIdsRef.current.get(id);
        if (serverId === undefined) continue;
        touchedRows.add(serverId);
        serverIds.set(id, serverId);
      }

      const local = new Map(poisRef.current.map((poi) => [poi.id, poi]));
      const merged: POI[] = [];
      const mergedIds = new Set<string>();
      for (const poi of loaded) {
        const row = serverIds.get(poi.id);
        if (touched.has(poi.id)) {
          // Edited here since: the local version wins; deleted: stays gone.
          const mine = local.get(poi.id);
          if (mine) merged.push(mine);
        } else if (row === undefined || !touchedRows.has(row)) {
          merged.push(poi);
        }
      }
      for (const poi of merged) mergedIds.add(poi.id);
      for (const id of touched) {
        const mine = local.get(id);
        if (mine && !mergedIds.has(id)) merged.push(mine);
      }

      serverIdsRef.current = serverIds;
      commit(() => merged);
    } catch (error) {
      console.error("Failed to load POIs:", error);
      notifyError(tRef.current("poiLoadFailed"));
    } finally {
      setIsLoading(false);
    }
  }, [commit, parentId]);

  /**
   * Generate unique POI ID
   */
  const generateId = useCallback(() => {
    return `poi-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }, []);

  /**
   * Update existing POI. Declared ahead of `createMarker`/`renderMarkers`
   * (its original position, further down, is where `addPOI` also lives) —
   * `renderMarkers` calls this from a marker's `dragend` handler (TD-71,
   * SPEC-005 §5.B), and a `const` referenced before its own declaration in
   * the same function body is a TS/TDZ error even inside a closure that
   * only runs later.
   */
  const updatePOI = useCallback(
    (id: string, updates: Partial<Omit<POI, "id" | "createdAt">>) => {
      const previous = poisRef.current.find((poi) => poi.id === id);
      if (!previous) return;

      touch([id]);

      commit((current) =>
        current.map((poi) =>
          poi.id === id ? { ...poi, ...updates, updatedAt: Date.now() } : poi
        )
      );

      void enqueue(id, async () => {
        const serverId = serverIdsRef.current.get(id);
        // No server id means the create failed and this POI was already rolled
        // back out of the list. Nothing to update.
        if (serverId === undefined) return;

        const restore = () => {
          commit((current) =>
            current.map((poi) => (poi.id === id ? previous : poi))
          );
          notifyError(tRef.current("poiSaveFailed", { title: previous.title }));
        };

        try {
          const result = await updatePoiAction({
            id: serverId,
            ...(updates.title !== undefined && { title: updates.title }),
            ...(updates.description !== undefined && {
              description: updates.description,
            }),
            ...(updates.lat !== undefined && { lat: updates.lat }),
            ...(updates.lng !== undefined && { lng: updates.lng }),
            ...(updates.category !== undefined && {
              category: updates.category,
            }),
          });

          if (!result.ok) restore();
        } catch (error) {
          console.error("Failed to update POI:", error);
          restore();
        }
      });
    },
    [commit, enqueue, touch]
  );

  /**
   * Create marker for POI
   */
  const createMarker = useCallback(
    async (poi: POI) => {
      if (!map) return null;

      try {
        const L = await import("leaflet");
        const markerBgClass = getCategoryMarkerBgClass(poi.category);

        const marker = L.marker([poi.lat, poi.lng], {
          // TD-71, SPEC-005 §5.B — a placed marker can be dragged to a new
          // spot; `renderMarkers` wires the `dragend` handler once this
          // returns, since `updatePOI` isn't in scope here. Not on a
          // player's map (SPEC-022 T7).
          draggable: !readOnly,
          // TD-133 — Leaflet's default, stated: tabindex="0" and
          // role="button" on the icon; `renderMarkers` names it.
          keyboard: true,
          icon: L.divIcon({
            // `group`: the selected state (SPEC-035 §5.6) is a class on
            // this element, read by the pin inside.
            className: "custom-poi-marker group",
            html: `
          <div class="w-8 h-8 flex items-center justify-center -rotate-45 ring-1 ring-ink/40 group-[.is-selected]:outline-2 group-[.is-selected]:outline-offset-2 group-[.is-selected]:outline-accent border-3 border-surface-raised rounded-[50%_50%_50%_0] ${markerBgClass}">
            <div class="rotate-45 text-sm" aria-hidden="true">📍</div>
          </div>
        `,
            iconSize: [32, 32],
            iconAnchor: [16, 32],
            popupAnchor: [0, -32],
          }),
        }).addTo(map);
        tagMapLayer(marker, landmarkMapKey(poi.id));

        // No `bindPopup` here (unlike before T7): clicking a landmark now
        // opens the place popover (`PlacePopover`, `renderMarkers`'s own
        // `click` handler below) instead of Leaflet's native, read-only one
        // — the same supersession `useNavigableChildren`'s zone markers
        // already went through in T2.
        return marker;
      } catch (error) {
        console.error("Failed to create POI marker:", error);
        return null;
      }
    },
    [map, readOnly]
  );

  /**
   * Render all POI markers on map
   */
  const renderMarkers = useCallback(async () => {
    if (!map) return;

    // See note 3 in the hook's doc comment: this run's ticket. Any later run
    // increments the counter, which tells this one to stop and clean up
    // instead of writing stale markers into a map another run now owns.
    renderGenerationRef.current += 1;
    const generation = renderGenerationRef.current;

    // Clear existing markers
    markersRef.current.forEach((marker) => {
      if (map.hasLayer(marker)) {
        map.removeLayer(marker);
      }
    });
    markersRef.current.clear();

    // Create new markers
    for (const poi of pois) {
      const marker = await createMarker(poi);

      if (generation !== renderGenerationRef.current) {
        // Superseded mid-flight. This marker is already on the map but no
        // longer belongs to anyone, so remove it here — leaving it is exactly
        // the orphan this guard exists to prevent.
        if (marker && map.hasLayer(marker)) {
          map.removeLayer(marker);
        }
        return;
      }

      if (marker) {
        // A drop shouldn't also open the popover for the landmark just
        // dragged — the same explicit guard `useNavigableChildren` uses for
        // its own zone markers (T2), for the same reason: Leaflet's own
        // click suppression after a drag isn't a documented guarantee.
        // Scoped per marker (a plain closure variable), not a hook ref.
        let justDragged = false;

        // TD-71, SPEC-005 §5.B — reposition on drop. `updatePOI` already
        // does the optimistic-update/revert/toast dance; this only has to
        // read the marker's new position and hand it off.
        marker.on("dragend", () => {
          justDragged = true;
          const { lat, lng } = marker.getLatLng();
          updatePOI(poi.id, { lat, lng });
          // Leaflet fires any synthetic post-drag click synchronously, in
          // the same tick as `dragend` — this clears the guard right after,
          // so a later, genuine click on the same marker still opens the
          // popover.
          setTimeout(() => {
            justDragged = false;
          }, 0);
        });

        // T7 — opens the place popover, mirroring `useNavigableChildren`'s
        // own marker click. Guarded on a resolved server id: a POI clicked
        // in the brief optimistic window before its `createPoi` round trip
        // lands has no database id yet, and every consumer of this click
        // (`fetchEntitiesAtPlace`, the edit/delete machinery) needs one.
        //
        // The guard hands that id over rather than merely asserting it
        // exists (TD-108). Checking `has` and then letting the caller read
        // the id off `poi.id` was the shape that shipped, and it guards the
        // wrong half: it refuses the harmless click — no row yet — and
        // permits the broken one, because once the create resolves `POI.id`
        // is still the client key note 1 keeps it as. `Number("poi-1788…")`
        // is `NaN`, and Prisma serialises that to `null`, so the popover's
        // entity query became `WHERE "poiId" IS NULL` and listed every
        // unattached NPC and deity as present at the landmark.
        const openPopover = (returnFocusTo?: FocusReturnTarget) => {
          const serverId = serverIdsRef.current.get(poi.id);
          if (serverId === undefined) return;
          if (returnFocusTo) {
            onPOIClickRef.current?.(poi, serverId, returnFocusTo);
          } else {
            onPOIClickRef.current?.(poi, serverId);
          }
        };
        marker.on("click", () => {
          if (justDragged) return;
          openPopover();
        });
        // TD-133 — Enter/Space takes the same path, server-id guard included.
        makeKeyboardActivatable(marker, poi.title, openPopover);

        markersRef.current.set(poi.id, marker);
      }
    }
  }, [map, pois, createMarker, updatePOI]);

  /**
   * Add new POI
   *
   * Returns the optimistic POI synchronously — the marker is on the map
   * before the write starts. If the write fails the POI is removed again and
   * the user is told.
   */
  const addPOI = useCallback(
    (
      title: string,
      lat: number,
      lng: number,
      category: POICategory,
      description?: string
    ): POI => {
      const now = Date.now();
      const newPOI: POI = {
        id: generateId(),
        title,
        description,
        lat,
        lng,
        category,
        createdAt: now,
        updatedAt: now,
      };

      touch([newPOI.id]);
      commit((current) => [...current, newPOI]);

      void enqueue(newPOI.id, async () => {
        try {
          const result = await createPoi({
            title,
            lat,
            lng,
            category,
            zoneId: parentId,
            ...(description !== undefined && { description }),
          });

          if (!result.ok) {
            commit((current) => current.filter((poi) => poi.id !== newPOI.id));
            notifyError(tRef.current("poiSaveFailed", { title }));
            return;
          }

          serverIdsRef.current.set(newPOI.id, result.id);
        } catch (error) {
          console.error("Failed to create POI:", error);
          commit((current) => current.filter((poi) => poi.id !== newPOI.id));
          notifyError(tRef.current("poiSaveFailed", { title }));
        }
      });

      return newPOI;
    },
    [commit, enqueue, generateId, parentId, touch]
  );

  /**
   * Delete POI
   */
  /**
   * Takes a landmark off the map optimistically, persists that with
   * `persist`, and puts it back exactly where it was if the write fails.
   *
   * Shared by `deletePOI` and `unplacePOI` (SPEC-017 T10). The two differ
   * only in which write they make and what to say when it fails — the
   * optimistic removal, the marker teardown, the per-id queue and the
   * rollback are one mechanism, and a second copy of it would drift from
   * this one (TD-77 is what that looks like).
   */
  const removeFromMap = useCallback(
    (
      id: string,
      persist: (serverId: number) => Promise<void>,
      failureKey: "poiDeleteFailed" | "placeUnplaceFailed"
    ) => {
      const index = poisRef.current.findIndex((poi) => poi.id === id);
      if (index === -1) return Promise.resolve();

      const removed = poisRef.current[index];
      if (!removed) return Promise.resolve();

      touch([id]);

      commit((current) => current.filter((poi) => poi.id !== id));

      // Remove marker
      const marker = markersRef.current.get(id);
      if (marker && map?.hasLayer(marker)) {
        map.removeLayer(marker);
      }
      markersRef.current.delete(id);

      return enqueue(id, async () => {
        const serverId = serverIdsRef.current.get(id);
        // Never persisted — either the create failed, or this POI only ever
        // existed optimistically. Either way there is no row to write to,
        // and the queue is per id, so the create has already resolved one
        // way or the other by the time this runs.
        if (serverId === undefined) return;

        try {
          await persist(serverId);
        } catch (error) {
          console.error("Failed to remove POI from the map:", error);
          // Put it back where it was, rather than at the end.
          commit((current) => {
            const restored = [...current];
            restored.splice(Math.min(index, restored.length), 0, removed);
            return restored;
          });
          notifyError(tRef.current(failureKey, { title: removed.title }));
        }
      });
    },
    [commit, enqueue, map, touch]
  );

  const deletePOI = useCallback(
    (id: string) => {
      void removeFromMap(
        id,
        async (serverId) => {
          await deletePoiAction(serverId);
          serverIdsRef.current.delete(id);
        },
        "poiDeleteFailed"
      );
    },
    [removeFromMap]
  );

  /**
   * Sends a landmark back to the unpositioned pool (SPEC-017 T10) — the same
   * disappearance from the map as a delete, and the opposite of it in the
   * database: the row keeps its title, its description and its zone, and
   * only loses its coordinates.
   *
   * Here rather than in `WorldMap` because the id mapping is here.
   * `POI.id` is a client id that `addPOI` never swaps for the real one, so
   * a landmark created in this session carries something like `poi-3f2a`
   * until the next load — `Number(poi.id)` on it is `NaN`, which an e2e
   * caught (the popover stayed open on a landmark created moments before).
   * `serverIdsRef` is the only thing that knows the row's real id.
   */
  const unplacePOI = useCallback(
    (id: string) =>
      removeFromMap(
        id,
        async (serverId) => {
          const result = await unplaceLandmarkAction({ id: serverId });
          // A refusal is not an exception, but it wants the same rollback:
          // the row still has its position, so the marker has to come back.
          if (!result.ok) throw new Error("unplaceLandmark refused the write");
        },
        "placeUnplaceFailed"
      ),
    [removeFromMap]
  );

  /**
   * Clear all POIs
   */
  const clearAllPOIs = useCallback(() => {
    const cleared = poisRef.current;
    touch(cleared.map((poi) => poi.id));

    commit(() => []);

    // Clear all markers
    markersRef.current.forEach((marker) => {
      if (map?.hasLayer(marker)) {
        map.removeLayer(marker);
      }
    });
    markersRef.current.clear();

    for (const poi of cleared) {
      void enqueue(poi.id, async () => {
        const serverId = serverIdsRef.current.get(poi.id);
        if (serverId === undefined) return;

        try {
          await deletePoiAction(serverId);
          serverIdsRef.current.delete(poi.id);
        } catch (error) {
          console.error("Failed to delete POI:", error);
          commit((current) => [...current, poi]);
          notifyError(tRef.current("poiDeleteFailed", { title: poi.title }));
        }
      });
    }
  }, [commit, enqueue, map, touch]);

  /**
   * Get POIs by category
   */
  const getPOIsByCategory = useCallback(
    (category: POICategory): POI[] => {
      return pois.filter((poi) => poi.category === category);
    },
    [pois]
  );

  /**
   * Export POIs as GeoJSON
   */
  const exportGeoJSON = useCallback((): POIGeoJSON => {
    return {
      type: "FeatureCollection",
      features: pois.map((poi) => ({
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [poi.lng, poi.lat],
        },
        properties: {
          id: poi.id,
          title: poi.title,
          description: poi.description,
          category: poi.category,
          createdAt: poi.createdAt,
          updatedAt: poi.updatedAt,
        },
      })),
    };
  }, [pois]);

  /**
   * Import POIs from GeoJSON
   *
   * Each imported POI is created on the server independently, so one bad
   * entry cannot lose the rest of the file.
   */
  const importGeoJSON = useCallback(
    (geojson: POIGeoJSON) => {
      try {
        const importedPOIs: POI[] = geojson.features.map((feature) => ({
          // A fresh client id, never the file's: an imported id is a foreign
          // string that could collide with a POI already on the map.
          id: generateId(),
          title: feature.properties.title,
          description: feature.properties.description,
          lat: feature.geometry.coordinates[1],
          lng: feature.geometry.coordinates[0],
          category: feature.properties.category,
          createdAt: feature.properties.createdAt || Date.now(),
          updatedAt: feature.properties.updatedAt || Date.now(),
        }));

        touch(importedPOIs.map((poi) => poi.id));
        commit((current) => [...current, ...importedPOIs]);

        for (const poi of importedPOIs) {
          void enqueue(poi.id, async () => {
            try {
              const result = await createPoi({
                title: poi.title,
                lat: poi.lat,
                lng: poi.lng,
                category: poi.category,
                zoneId: parentId,
                ...(poi.description !== undefined && {
                  description: poi.description,
                }),
              });

              if (!result.ok) {
                commit((current) => current.filter((p) => p.id !== poi.id));
                notifyError(
                  tRef.current("poiSaveFailed", { title: poi.title })
                );
                return;
              }

              serverIdsRef.current.set(poi.id, result.id);
            } catch (error) {
              console.error("Failed to create imported POI:", error);
              commit((current) => current.filter((p) => p.id !== poi.id));
              notifyError(tRef.current("poiSaveFailed", { title: poi.title }));
            }
          });
        }

        return importedPOIs.length;
      } catch (error) {
        console.error("Failed to import GeoJSON:", error);
        throw new Error("Invalid GeoJSON format");
      }
    },
    [commit, enqueue, generateId, parentId, touch]
  );

  /**
   * Fly to POI location.
   *
   * Used to also `openPopup()` on arrival, on a timer matched to the flight
   * duration. That went with the native popup T7 removed — with none bound,
   * `openPopup` is a silent no-op, so the timer is gone too rather than left
   * as a call that looks like it does something. Flying does not open the
   * place popover in its stead: the popover is the answer to "I clicked
   * this", and `onFlyTo` is reached from the panel's own list, where the row
   * already shows what the popover would.
   */
  const flyToPOI = useCallback(
    (poi: POI) => {
      if (!map) return;
      map.flyTo([poi.lat, poi.lng], 16, {
        duration: 1.5,
      });
    },
    [map]
  );

  /**
   * Opens a landmark's popover as a click on its marker does (SPEC-038 T6,
   * the map's place list), with the row id only this hook knows. A
   * landmark whose create has not resolved yet has none, and is skipped.
   */
  const openPOI = useCallback((poi: POI) => {
    const serverId = serverIdsRef.current.get(poi.id);
    if (serverId === undefined) return;
    onPOIClickRef.current?.(poi, serverId);
  }, []);

  // Load POIs on mount
  useEffect(() => {
    void loadPOIs();
  }, [loadPOIs]);

  // Render markers when POIs or map changes
  useEffect(() => {
    if (!isLoading) {
      void renderMarkers();
    }
  }, [pois, map, isLoading, renderMarkers]);

  // Cleanup on unmount
  useEffect(() => {
    const markers = markersRef.current;
    return () => {
      markers.forEach((marker) => {
        if (map?.hasLayer(marker)) {
          map.removeLayer(marker);
        }
      });
      markers.clear();
    };
  }, [map]);

  return {
    pois,
    isLoading,
    addPOI,
    updatePOI,
    deletePOI,
    unplacePOI,
    clearAllPOIs,
    getPOIsByCategory,
    exportGeoJSON,
    importGeoJSON,
    flyToPOI,
    openPOI,
    poiCount: pois.length,
    // Re-runs the same load `loadPOIs` does on mount (TD-71, SPEC-005 §5.A)
    // — positioning a previously-unplaced `kind: "poi"` child happens
    // through a direct `updatePoi` call outside this hook's own optimistic
    // path (it isn't in `pois` yet, so `updatePOI` has nothing to find), so
    // the caller reloads explicitly once that write lands.
    reloadPOIs: loadPOIs,
  };
}
