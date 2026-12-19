import type { ComponentProps } from "react";
import type { MapPOIPanel } from "@/app/modules/maps/components/map/MapPOIPanel";
import type { WorldMapState } from "@/app/features/geography/hooks/useWorldMap";

/** The POI panel's props, read off the state `useWorldMap` wires together. */
export default function poiPanelProps(
  map: WorldMapState
): ComponentProps<typeof MapPOIPanel> {
  const { poiPanel, poiManager } = map;
  return {
    isOpen: poiPanel.isOpen,
    onClose: poiPanel.close,
    pois: poiManager.pois,
    filterCategory: poiPanel.filterCategory,
    onAddPOI: poiManager.addPOI,
    onUpdatePOI: poiManager.updatePOI,
    onDeletePOI: poiManager.deletePOI,
    onClearAll: poiManager.clearAllPOIs,
    onExport: map.fileIO.handleExport,
    onImport: (file) => void map.fileIO.handleImport(file),
    onFlyTo: poiManager.flyToPOI,
    onRequestLocation: map.placement.requestLocation,
    onClearCoordinates: poiPanel.clearCoordinates,
    onModeChange: poiPanel.changeMode,
    isSelectingLocation: poiPanel.isSelectingLocation,
    initialLat: poiPanel.initialCoords?.lat,
    initialLng: poiPanel.initialCoords?.lng,
    cursorLat: poiPanel.cursorCoords?.lat,
    cursorLng: poiPanel.cursorCoords?.lng,
    mode: poiPanel.mode,
    onAddPlace: map.addPlace,
    pendingFootprint: poiPanel.pendingFootprint,
    onFootprintConsumed: poiPanel.consumeFootprint,
    editTarget: poiPanel.editTarget,
    mapCorners: map.mapCorners,
    onFormPositionChange: map.setFormPosition,
    initialTitle: poiPanel.initialTitle,
  };
}
