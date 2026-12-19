"use client";

import { useNavigableChildren } from "@/app/modules/maps/hooks/useNavigableChildren";
import type { WorldMapProps } from "@/app/features/geography/worldMapProps";
import { useAreaDrawing } from "./useAreaDrawing";
import { useAddPlace } from "./useAddPlace";
import { useLandmarkActions } from "./useLandmarkActions";
import { useMapClickPlacement } from "./useMapClickPlacement";
import { useMapPlaceList } from "./useMapPlaceList";
import { usePlacePositioning } from "./usePlacePositioning";
import { usePOIFileIO } from "./usePOIFileIO";
import { useWorldMapBase } from "./useWorldMapBase";

/**
 * Everything `WorldMap` wires together (TD-127): each concern lives in its
 * own hook; what is left here is the order they depend on each other in —
 * the landmark actions need `usePOIManager`, which needs the popover's click
 * handler, and the places hide the one being redrawn.
 */
export function useWorldMap(props: WorldMapProps) {
  const base = useWorldMapBase(props);
  const { parentId, onDescend } = props;
  const { popover, poiManager, poiPanel, bumpPlaces, readOnly } = base;
  const landmark = useLandmarkActions({
    closePopover: popover.close,
    openPOIPanelForEdit: poiPanel.openEdit,
    setEditingZone: base.panels.setEditingZone,
    unplacePOI: poiManager.unplacePOI,
    deletePOI: poiManager.deletePOI,
    onPlacesChanged: bumpPlaces,
  });
  const area = useAreaDrawing({
    parentId,
    bounds: base.effectiveBounds,
    onArm: poiPanel.cancelLocationSelection,
    onAreaDrawn: poiPanel.openAddForFootprint,
    onPlacesChanged: bumpPlaces,
  });
  const places = useNavigableChildren(
    parentId,
    popover.handlePlaceClick,
    base.placesRefetchToken,
    // Hidden while redrawn or edited: the drawing or the editor stands in.
    area.editingArea?.id ?? area.editingOutline?.id ?? null,
    readOnly
  );
  const placement = useMapClickPlacement({
    places,
    contextMenuLatLng: base.contextMenu.position?.latlng ?? null,
    isSelectingLocation: poiPanel.isSelectingLocation,
    pickLocation: poiPanel.pickLocation,
    cancelLocationSelection: poiPanel.cancelLocationSelection,
    toggleLocationSelection: poiPanel.toggleLocationSelection,
    disarmAreaDrawing: area.disarm,
    onDescend,
  });
  const positioning = usePlacePositioning({
    parentId,
    ancestorIds: props.ancestorIds,
    refetchToken: base.placesRefetchToken,
    onPlacesChanged: bumpPlaces,
    reloadPOIs: poiManager.reloadPOIs,
    readOnly,
  });
  const addPlace = useAddPlace(parentId, bumpPlaces);
  const fileIO = usePOIFileIO(poiManager);
  const placeList = useMapPlaceList({
    places,
    pois: poiManager.pois,
    openPlace: popover.handlePlaceClick,
    openPOI: poiManager.openPOI,
  });
  return {
    ...base,
    landmark,
    area,
    placement,
    positioning,
    addPlace,
    fileIO,
    placeList,
  };
}

export type WorldMapState = ReturnType<typeof useWorldMap>;
