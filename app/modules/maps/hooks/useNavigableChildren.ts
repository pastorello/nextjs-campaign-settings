"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  placeMapKey,
  tagMapLayer,
} from "@/app/modules/maps/lib/utils/selectedLayer";
import type { Layer } from "leaflet";

import { useLeafletMap } from "./useLeafletMap";
import fetchPlaceChildren from "@/app/lib/data/maps/fetchPlaceChildren";
import updateZonePosition from "@/app/lib/data/maps/updateZonePosition";
import { notifyError } from "@/app/lib/notifications/notify";
import { NAVIGABLE_PLACE_KINDS } from "@/app/modules/maps/constants/place-kinds";
import {
  isFootprint,
  type Footprint,
} from "@/app/modules/maps/lib/utils/footprint";
import {
  makeKeyboardActivatable,
  type FocusReturnTarget,
} from "@/app/modules/maps/lib/utils/keyboardActivation";
import textLabel from "@/app/modules/maps/lib/utils/textLabel";
import type PlaceChild from "@/app/lib/definitions/interfaces/maps/PlaceChild";

export interface NavigableChild {
  id: number;
  title: string;
  // Shown in the place popover (SPEC-016 T2) alongside the title.
  description: string | null;
  lat: number;
  lng: number;
  // The child's own map — what `GeographyExplorer` needs to descend into it.
  // `null` for a positioned child that has never been given one (SPEC-007
  // T1): it is still reachable, just empty ground with an upload control on
  // it once `onDescend` fires, rather than a place to browse.
  mapImage: string | null;
  mapBounds: unknown;
  mapInitialView: unknown;
  mapInitialZoom: number | null;
  // The rectangle this child casts on the current map (SPEC-009 T2), or
  // `null` for a point. An area always has a map (rule 1), so unlike
  // `mapImage` this never needs the "positioned but undrawn" distinction.
  footprint: Footprint | null;
  // The child's own map's grid configuration (SPEC-015 §6) — carried so
  // descending seeds the stack entry with it, like the framing fields above.
  gridColumns: number | null;
  gridScale: string | null;
  // The place's picture (SPEC-020 T3), a `recordImage` id — handed to
  // `ZoneEditPanel`'s image field.
  imageId: number | null;
  // The place's other names, one per line (SPEC-043) — handed to
  // `ZoneEditPanel`, shown in the popover and matched by the side list.
  searchAliases: string | null;
}

/**
 * Renders the current place's navigable children (SPEC-004 §10 M7 — the fix
 * for the "clicking the material world does nothing" defect in §1; T2 widens
 * "navigable" from `region` alone to `NAVIGABLE_PLACE_KINDS`) as clickable
 * markers, calling `onPlaceClick` when one is clicked.
 *
 * `onPlaceClick` used to descend straight into the child; SPEC-016 T2
 * repurposed the click to open `WorldMap`'s place popover instead — the
 * callback's shape is unchanged (`(child: NavigableChild) => void`), only
 * what the caller does with it. Descending is now the popover's own "Apri
 * mappa" action, invoked by `WorldMap` separately.
 *

 * A positioned child with no map of its own is included too (SPEC-007 T1) —
 * excluding it, the earlier behaviour, is exactly the bug SPEC-007 §1
 * describes: four branches were positioned but permanently unreachable
 * because nothing could ever click through to give them a map. It renders
 * with a distinct icon so the DM can tell "not drawn yet" from "drawn".
 *
 * A navigable place is created through `MapPOIPanel`'s kind selector
 * (SPEC-004 M5), which doesn't touch this hook's own list —
 * `refetchToken` is how the panel's caller asks for a reload after a
 * successful create, the same way `parentId` changing already triggers one
 * when the DM descends.
 *
 * `editingChildId` (SPEC-009 T5) hides one area's rectangle while `WorldMap`
 * has a redraw-to-replace gesture armed on it — the temporary rectangle
 * `useDrawArea` draws over the same ground is the only one visible during
 * that gesture, rather than two overlapping rectangles.
 */
export function useNavigableChildren(
  parentId: number,
  // `returnFocusTo` is set only for a keyboard activation (TD-133): the
  // focused marker/area, for the popover to hand focus back to.
  onPlaceClick: (
    child: NavigableChild,
    returnFocusTo?: FocusReturnTarget
  ) => void,
  refetchToken: number = 0,
  editingChildId: number | null = null,
  // SPEC-022 T7: a player's map. Nothing to drag: a reposition is the DM's,
  // and its action would refuse anyway.
  readOnly: boolean = false
): NavigableChild[] {
  const map = useLeafletMap();
  const t = useTranslations("geography.errors");
  const [children, setChildren] = useState<NavigableChild[]>([]);
  // Holds either a point child's `Marker` or an area child's `Rectangle`
  // (SPEC-009 T2) — both satisfy `Layer`, which is all cleanup here needs.
  const markersRef = useRef<Layer[]>([]);
  const onPlaceClickRef = useRef(onPlaceClick);
  useEffect(() => {
    onPlaceClickRef.current = onPlaceClick;
  });

  // Reference kept fresh the same way `onDescendRef` is, for the same
  // reason: read from inside a Leaflet event handler created once per
  // marker, not re-bound on every render.
  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
  });

  // Readable synchronously, unlike `children` itself — React does not
  // guarantee a `setState` updater runs before the next line of caller
  // code, so `repositionChild` cannot read `previous` off it directly (the
  // same reason `usePOIManager` keeps `poisRef` alongside its own state).
  const childrenRef = useRef<NavigableChild[]>([]);
  useEffect(() => {
    childrenRef.current = children;
  }, [children]);

  /**
   * Repositions a navigable child on drag (TD-71, SPEC-005 §5.B) —
   * optimistic, matching `usePOIManager.updatePOI`'s revert-on-failure
   * shape, though simpler: there is no operation queue here, since a
   * navigable place has no create-then-immediately-drag race to guard
   * against (SPEC-005's picker positions it before any marker exists to
   * drag). Only ever sends `lat`/`lng` — never `category`, which would
   * silently write a `poi`-only field onto this row.
   */
  const repositionChild = useCallback(
    async (id: number, lat: number, lng: number) => {
      const previous = childrenRef.current.find((child) => child.id === id);
      if (!previous) return;

      setChildren((current) =>
        current.map((child) =>
          child.id === id ? { ...child, lat, lng } : child
        )
      );

      const revert = () => {
        setChildren((current) =>
          current.map((child) => (child.id === id ? previous : child))
        );
        notifyError(
          tRef.current("placePositionFailed", { title: previous.title })
        );
      };

      try {
        // `updateZonePosition`, not `placeZone`: this is SPEC-005's drag
        // of a marker already on this map, which TD-93's invariant leaves
        // free. SPEC-017 T3 turned that distinction from an argument into
        // the function you call.
        const result = await updateZonePosition({ id, lat, lng });
        if (!result.ok) revert();
      } catch (error) {
        console.error("Failed to reposition navigable place:", error);
        revert();
      }
    },
    []
  );

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const rows = await fetchPlaceChildren(parentId);
        const navigable = rows.filter(
          (
            row
          ): row is PlaceChild & {
            lat: number;
            lng: number;
          } =>
            (NAVIGABLE_PLACE_KINDS as readonly string[]).includes(row.kind) &&
            row.lat !== null &&
            row.lng !== null
        );
        if (cancelled) return;
        setChildren(
          navigable.map((row) => ({
            id: row.id,
            title: row.title,
            description: row.description,
            lat: row.lat,
            lng: row.lng,
            mapImage: row.mapImage,
            mapBounds: row.mapBounds,
            mapInitialView: row.mapInitialView,
            mapInitialZoom: row.mapInitialZoom,
            footprint: isFootprint(row.footprint) ? row.footprint : null,
            gridColumns: row.gridColumns,
            gridScale: row.gridScale,
            imageId: row.imageId,
            searchAliases: row.searchAliases,
          }))
        );
      } catch (error) {
        console.error("Failed to load navigable places:", error);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [parentId, refetchToken]);

  useEffect(() => {
    if (!map) return;

    let cancelled = false;

    const draw = async () => {
      const L = await import("leaflet");
      if (cancelled) return;

      markersRef.current.forEach((marker) => {
        if (map.hasLayer(marker)) map.removeLayer(marker);
      });
      markersRef.current = [];

      for (const child of children) {
        // SPEC-009 T5 — hidden while its own redraw gesture is armed; the
        // temporary rectangle `useDrawArea` draws stands in for it.
        if (child.id === editingChildId) continue;

        // SPEC-009 T2 — an area renders as the outline it was drawn as (a
        // polygon since SPEC-024), with its label always visible, rather
        // than a pin. Redrawing an existing area (T5) is a separate armed
        // gesture, not a drag on this shape — it is never draggable itself.
        if (child.footprint) {
          const area = L.polygon(child.footprint.ring, {
            // SPEC-035 §5.6 — a region is an accent outline over a light
            // accent wash; token classes beat the SVG attributes Leaflet
            // writes from its default `color`.
            className: "stroke-accent fill-accent",
            weight: 2,
            fillOpacity: 0.15,
          }).addTo(map);
          tagMapLayer(area, placeMapKey(child.id));
          area.bindTooltip(textLabel(child.title), {
            permanent: true,
            direction: "center",
            className: "place-area-label",
          });
          // The label sits at the stored centre, a point guaranteed inside
          // the outline (SPEC-024 §5): Leaflet's own centre is the centroid,
          // which a concave region's can miss, putting its name in the
          // empty ground of a neighbour.
          area.openTooltip([child.lat, child.lng]);
          area.on("click", () => {
            onPlaceClickRef.current(child);
          });
          // TD-133 — an SVG path is not focusable by default; this makes it
          // a named, Enter/Space-activated button like a pin.
          makeKeyboardActivatable(area, child.title, (trigger) => {
            onPlaceClickRef.current(child, trigger);
          });
          markersRef.current.push(area);
          continue;
        }

        // SPEC-007 T1 — dashed and hollow for "positioned but no map of its
        // own yet" versus the solid dot of an actually-drawn place, so the DM
        // can tell the two apart before clicking through. SPEC-035 §5.6: an
        // accent dot on a parchment halo; the 36px box stays the hit area.
        const hasMap = child.mapImage !== null;
        const marker = L.marker([child.lat, child.lng], {
          // TD-71, SPEC-005 §5.B — draggable to reposition, for the DM.
          draggable: !readOnly,
          // TD-133 — Leaflet's default, stated: the icon gets tabindex="0"
          // and role="button"; `makeKeyboardActivatable` below names it.
          keyboard: true,
          icon: L.divIcon({
            // `group`: the selected state (SPEC-035 §5.6) is a class on
            // this element, read by the dot inside.
            className: "custom-navigable-marker group",
            html: `
          <div class="w-9 h-9 flex items-center justify-center cursor-pointer">
            <div class="w-[22px] h-[22px] rounded-full border-2 ${hasMap ? "bg-accent border-surface-raised" : "bg-surface-raised border-dashed border-accent"} ring-4 ring-surface-raised/80 group-[.is-selected]:outline-2 group-[.is-selected]:outline-offset-4 group-[.is-selected]:outline-accent group-[.is-selected]:ring-surface-raised" aria-hidden="true"></div>
          </div>
        `,
            iconSize: [36, 36],
            iconAnchor: [18, 18],
          }),
        }).addTo(map);
        tagMapLayer(marker, placeMapKey(child.id));
        marker.bindTooltip(textLabel(child.title));

        // A drop shouldn't also open the popover for the place just dragged
        // — Leaflet's own click suppression after a drag isn't a documented
        // guarantee across versions/touch, so this hook makes it explicit.
        // Scoped per marker (a plain closure variable, not a hook ref):
        // dragging one marker must never suppress a genuine click on
        // another.
        let justDragged = false;
        marker.on("dragend", () => {
          justDragged = true;
          const { lat, lng } = marker.getLatLng();
          void repositionChild(child.id, lat, lng);
          // Leaflet fires any synthetic post-drag click synchronously, in
          // the same tick as `dragend` — this clears the guard right after,
          // so a later, genuine click on the same marker still opens the
          // popover.
          setTimeout(() => {
            justDragged = false;
          }, 0);
        });
        marker.on("click", () => {
          if (justDragged) return;
          onPlaceClickRef.current(child);
        });
        // TD-133 — Enter/Space opens the same popover a click does. No drag
        // guard: a key press never follows a drag.
        makeKeyboardActivatable(marker, child.title, (trigger) => {
          onPlaceClickRef.current(child, trigger);
        });
        markersRef.current.push(marker);
      }
    };

    void draw();

    return () => {
      cancelled = true;
      markersRef.current.forEach((marker) => {
        if (map.hasLayer(marker)) map.removeLayer(marker);
      });
      markersRef.current = [];
    };
  }, [map, children, repositionChild, editingChildId, readOnly]);

  return children;
}
