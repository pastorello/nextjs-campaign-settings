"use client";

import { useCallback, useMemo, useState } from "react";
import { useMapContextMenu } from "@/app/modules/maps/hooks/useMapContextMenu";
import { useMapMarkers } from "@/app/modules/maps/hooks/useMapMarkers";
import { usePOIManager } from "@/app/modules/maps/hooks/usePOIManager";
import { useSelectedMapLayer } from "@/app/modules/maps/hooks/useSelectedMapLayer";
import {
  landmarkMapKey,
  placeMapKey,
} from "@/app/modules/maps/lib/utils/selectedLayer";
import isValidString from "@/app/lib/utils/validators/isValidString";
import type { WorldMapProps } from "@/app/features/geography/worldMapProps";
import toMapCorners from "@/app/features/geography/toMapCorners";
import { useMapImageOverlay } from "./useMapImageOverlay";
import { useMeasureTool } from "./useMeasureTool";
import { usePlacePopover } from "./usePlacePopover";
import { usePOIPanel } from "./usePOIPanel";
import { useFormPositionMarker } from "./useFormPositionMarker";
import { useWorldMapPanels } from "./useWorldMapPanels";

/**
 * The map's own state: its image, panels, context menu, measuring, the
 * temporary markers (scratch pins, never stored: TD-86), the popover and the
 * landmarks. `bumpPlaces` reloads the places after a mutation: creating one
 * changes nothing else `useNavigableChildren` watches.
 */
export function useWorldMapBase(props: WorldMapProps) {
  const { parentId, mapUrl, gridColumns, gridScale, onDescend } = props;
  const readOnly = props.readOnly ?? false;
  const panels = useWorldMapPanels(parentId);
  const contextMenu = useMapContextMenu();
  const { effectiveBounds, imageSize } = useMapImageOverlay({
    mapUrl,
    bounds: props.bounds,
    initialView: props.initialView,
    initialZoom: props.initialZoom,
    runWithoutClosing: contextMenu.runWithoutClosing,
  });
  const mapCorners = useMemo(
    () => toMapCorners(effectiveBounds),
    [effectiveBounds]
  );
  // The position the place form holds, drawn on the map (TD-149).
  const [formPosition, setFormPosition] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  useFormPositionMarker(formPosition);
  const measure = useMeasureTool({
    parentId,
    gridColumns,
    gridScale,
    imageSize,
  });
  const markers = useMapMarkers();
  const [placesRefetchToken, setPlacesRefetchToken] = useState(0);
  const bumpPlaces = useCallback(() => setPlacesRefetchToken((n) => n + 1), []);
  const popover = usePlacePopover({
    parentId,
    isMeasuring: measure.isMeasuring,
    onDescend,
    onPlacesChanged: bumpPlaces,
  });
  // SPEC-035 §5.6: the place whose popover is open carries a second ring.
  const target = popover.target;
  const selectedMapKey =
    target === null
      ? null
      : target.kind === "zone"
        ? placeMapKey(target.place.id)
        : landmarkMapKey(target.poi.id);
  useSelectedMapLayer(selectedMapKey);
  const poiManager = usePOIManager(parentId, popover.handlePOIClick, readOnly);
  const poiPanel = usePOIPanel({ parentId });
  return {
    readOnly,
    hasMap: isValidString(mapUrl),
    panels,
    contextMenu,
    effectiveBounds,
    imageSize,
    mapCorners,
    setFormPosition,
    measure,
    markers,
    placesRefetchToken,
    bumpPlaces,
    popover,
    selectedMapKey,
    poiManager,
    poiPanel,
  };
}
