import type { ComponentProps } from "react";
import type PlacePopover from "@/app/features/geography/PlacePopover";
import type { PopoverTarget } from "@/app/features/geography/PlacePopover";
import type WorldMapContextMenu from "@/app/features/geography/WorldMapContextMenu";
import type WorldMapControls from "@/app/features/geography/WorldMapControls";
import type WorldMapDialogs from "@/app/features/geography/WorldMapDialogs";
import type WorldMapZoneEditor from "@/app/features/geography/WorldMapZoneEditor";
import type { WorldMapProps } from "@/app/features/geography/worldMapProps";
import type { WorldMapState } from "@/app/features/geography/hooks/useWorldMap";

/**
 * What each part of `WorldMap` receives, read off its props and the state
 * `useWorldMap` wires together — the map's render stays a list of parts.
 */

export function controlsProps(
  props: WorldMapProps,
  map: WorldMapState
): ComponentProps<typeof WorldMapControls> {
  return {
    hasMap: map.hasMap,
    isRoot: props.isRoot,
    readOnly: map.readOnly,
    gridColumns: props.gridColumns,
    gridScale: props.gridScale,
    imageSize: map.imageSize,
    isGridVisible: map.panels.isGridVisible,
    markerCount: map.markers.markers.length,
    isMeasuring: map.measure.isMeasuring,
    onExitMeasure: map.measure.exit,
    onToggleGrid: map.panels.toggleGrid,
    onOpenDialog: map.panels.setOpenDialog,
    onClearMarkers: map.markers.clearMarkers,
  };
}

export function dialogsProps(
  props: WorldMapProps,
  map: WorldMapState
): ComponentProps<typeof WorldMapDialogs> {
  return {
    parentId: props.parentId,
    placeTitle: props.placeTitle,
    parentTitle: props.parentTitle,
    isRoot: props.isRoot,
    hasMap: map.hasMap,
    readOnly: map.readOnly,
    gridColumns: props.gridColumns,
    gridScale: props.gridScale,
    imageSize: map.imageSize,
    openDialog: map.panels.openDialog,
    onCloseDialog: () => map.panels.setOpenDialog(null),
    onMapChanged: props.onMapChanged,
    onDeleted: props.onDeleted,
    onGridChanged: props.onGridChanged,
  };
}

export function zoneEditorProps(
  map: WorldMapState
): ComponentProps<typeof WorldMapZoneEditor> {
  return {
    editingZone: map.panels.editingZone,
    editingOutline: map.area.editingOutline,
    onCloseZone: () => map.panels.setEditingZone(null),
    onZoneEdited: map.bumpPlaces,
    armAreaRedraw: map.area.armAreaRedraw,
    armOutlineEdit: map.area.armOutlineEdit,
    saveOutline: map.area.saveOutline,
    cancelOutline: map.area.cancelOutline,
  };
}

/** "Apri mappa" is the only path left into `onDescend` (SPEC-016 T2/T7). */
export function popoverProps(
  props: WorldMapProps,
  map: WorldMapState,
  target: PopoverTarget
): ComponentProps<typeof PlacePopover> {
  const { popover, landmark } = map;
  return {
    target,
    returnFocusTo: popover.returnFocusTo,
    parentId: props.parentId,
    parentTitle: props.placeTitle,
    onClose: popover.close,
    onOpenMap: popover.handleOpenMap,
    onUnplace: (child) => void popover.handleUnplace(child),
    onDeleted: popover.handlePlaceDeleted,
    onEditZone: landmark.editZone,
    onEditLandmark: landmark.editLandmark,
    onUnplaceLandmark: (poi) => void landmark.unplaceLandmark(poi),
    onDeleteLandmark: landmark.deleteLandmark,
    readOnly: map.readOnly,
  };
}

export function contextMenuProps(
  props: WorldMapProps,
  map: WorldMapState
): ComponentProps<typeof WorldMapContextMenu> {
  const { contextMenu, poiPanel, positioning, readOnly } = map;
  return {
    isOpen: contextMenu.isOpen,
    position: contextMenu.position,
    onClose: contextMenu.close,
    onAddMarker: (lat, lng) => void map.markers.addMarker(lat, lng),
    onStartMeasurement: map.measure.start,
    editing: readOnly
      ? null
      : {
          onAddPOI: poiPanel.openAddAt,
          onAddSubMap: map.area.toggleDrawArea,
          onPositionPlace: (id, lat, lng) =>
            void positioning.positionPlace(id, lat, lng),
          onAddPlaceNamed: (title, lat, lng) =>
            poiPanel.openAddAt(lat, lng, title),
        },
    isAddPlaceHidden: readOnly || !!map.placement.contextMenuOverArea,
    unplacedHere: positioning.picker.here,
    unplacedElsewhere: positioning.picker.elsewhere,
    unpositionedCount: props.unpositionedCount,
    blockedUnpositionedCount: props.blockedUnpositionedCount ?? 0,
  };
}
