"use client";

import { LeafletMap } from "@/app/modules/maps/components/map/LeafletMap";
import { MapPOIPanel } from "@/app/modules/maps/components/map/MapPOIPanel";
import PlacePopover from "@/app/features/geography/PlacePopover";
import MapPlaceList from "@/app/features/geography/MapPlaceList";
import WorldMapControls from "@/app/features/geography/WorldMapControls";
import WorldMapDialogs from "@/app/features/geography/WorldMapDialogs";
import WorldMapZoneEditor from "@/app/features/geography/WorldMapZoneEditor";
import WorldMapContextMenu from "@/app/features/geography/WorldMapContextMenu";
import type { WorldMapProps } from "@/app/features/geography/worldMapProps";
import {
  contextMenuProps,
  controlsProps,
  dialogsProps,
  popoverProps,
  zoneEditorProps,
} from "@/app/features/geography/worldMapParts";
import poiPanelProps from "@/app/features/geography/poiPanelProps";
import { useWorldMap } from "@/app/features/geography/hooks/useWorldMap";

/**
 * WorldMap - the map view backing `/dashboard/geography`.
 *
 * A work-in-progress MVP over the vendored `app/modules/maps` module: it
 * wires up the panels and hooks the current UI actually reaches (POI CRUD,
 * measurement, the context menu, zoom/reset/fullscreen), not the module's
 * full component set. Country search/selection and its details panel are
 * not wired here yet — there is no entry point into them (TD-46) — so this
 * file omits them rather than carrying dead state for a feature nothing
 * triggers. See CLAUDE.md, "unused is not dead", for what's still scaffolding.
 *
 * `parentId` scopes the `kind: "poi"` panel (SPEC-002, via `usePOIManager`)
 * and the navigable-kind markers (SPEC-004 M7, via `useNavigableChildren`)
 * to the place currently being viewed — the fix for §1's "every POI renders
 * on every map" defect. `onDescend` is called when a navigable marker is
 * clicked; `GeographyExplorer` owns what happens next.
 *
 * `useLinkedEntityMarkers` (TD-70) is gone (SPEC-008 T8): an entity never
 * carries its own coordinates now, so it never gets an independent marker —
 * one attached to a landmark POI already renders at that POI's own marker,
 * one attached to a Zone directly renders nowhere on the map at all (§5).
 *
 * Each concern this component used to hold inline lives in its own hook
 * under `./hooks/` (TD-127): the image overlay, the measure tool, the
 * popover, the POI panel, area drawing, positioning unplaced places, and
 * GeoJSON file IO. `useWorldMap` wires them together and `worldMapParts`
 * reads each part's props off the result, so what stays here is the layout.
 */

function WorldMap(props: WorldMapProps) {
  const map = useWorldMap(props);
  const { poiPanel, area, measure, popover, readOnly } = map;
  const isCrosshair =
    poiPanel.isSelectingLocation ||
    area.isDrawingArea ||
    area.editingArea !== null ||
    measure.isMeasuring;
  return (
    // `h-full`, not `h-screen` (TD-84): it fills `GeographyExplorer`'s slot,
    // so the controls anchored to its edges stay on screen. SPEC-038 T6: the
    // map and its place list side by side from `lg`, the list over it below.
    <div className="relative flex size-full overflow-hidden">
      <div className="relative h-full min-w-0 flex-1 overflow-hidden">
        <LeafletMap
          className="size-full"
          // Fractional zoom, so the opening view can fill the area exactly
          // (cover), and a drag stops at the image's edge.
          zoomSnap={0}
          maxBoundsViscosity={1}
          onClick={map.placement.handleMapClick}
          onMouseMove={poiPanel.trackCursor}
          cursorStyle={isCrosshair ? "crosshair" : "grab"}
        ></LeafletMap>
        <WorldMapControls {...controlsProps(props, map)} />
        <WorldMapDialogs {...dialogsProps(props, map)} />
        <WorldMapZoneEditor {...zoneEditorProps(map)} />
        {popover.target && (
          <PlacePopover {...popoverProps(props, map, popover.target)} />
        )}
        <WorldMapContextMenu {...contextMenuProps(props, map)} />
        {/* The POI panel is the DM's alone (SPEC-022 T7). */}
        {!readOnly && <MapPOIPanel {...poiPanelProps(map)} />}
      </div>
      <MapPlaceList
        places={map.placeList.items}
        unplaced={
          readOnly ? [] : map.positioning.picker.here.map((row) => row.title)
        }
        selectedKey={map.selectedMapKey}
        onChoose={map.placeList.choose}
      />
    </div>
  );
}

export default WorldMap;
