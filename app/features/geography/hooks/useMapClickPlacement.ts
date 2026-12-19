"use client";

import { useCallback } from "react";
import type { NavigableChild } from "@/app/modules/maps/hooks/useNavigableChildren";
import {
  findContainingSibling,
  type Footprint,
} from "@/app/modules/maps/lib/utils/footprint";

type AreaChild = NavigableChild & { footprint: Footprint };

/**
 * Where a point may be placed on this map (SPEC-009 T4): ground inside a
 * child area belongs to that area's own map, one level down.
 *
 * - `contextMenuOverArea`: the area under the right-click, if any; the menu
 *   then keeps "Measure" and withholds "Add Place".
 * - `handleMapClick`: while picking a landmark's position, a click inside an
 *   area descends into it instead of dropping the pin (§3 rule 3). The panel
 *   stays open, so what the DM typed survives the descent.
 * - `requestLocation`: arming the pick disarms area drawing (SPEC-009 T2).
 */
export function useMapClickPlacement({
  places,
  contextMenuLatLng,
  isSelectingLocation,
  pickLocation,
  cancelLocationSelection,
  toggleLocationSelection,
  disarmAreaDrawing,
  onDescend,
}: {
  places: NavigableChild[];
  contextMenuLatLng: { lat: number; lng: number } | null;
  isSelectingLocation: boolean;
  pickLocation: (lat: number, lng: number) => void;
  cancelLocationSelection: () => void;
  toggleLocationSelection: () => void;
  disarmAreaDrawing: () => void;
  onDescend: (child: NavigableChild) => void;
}) {
  const areaChildren = places.filter(
    (child): child is AreaChild => child.footprint !== null
  );
  const contextMenuOverArea = contextMenuLatLng
    ? findContainingSibling(
        [contextMenuLatLng.lat, contextMenuLatLng.lng],
        areaChildren
      )
    : undefined;

  const handleMapClick = useCallback(
    (lat: number, lng: number) => {
      if (!isSelectingLocation) return;
      const containingArea = findContainingSibling([lat, lng], areaChildren);
      if (containingArea) {
        cancelLocationSelection();
        onDescend(containingArea);
        return;
      }
      pickLocation(lat, lng);
    },
    [
      isSelectingLocation,
      areaChildren,
      onDescend,
      cancelLocationSelection,
      pickLocation,
    ]
  );

  const requestLocation = useCallback(() => {
    disarmAreaDrawing();
    toggleLocationSelection();
  }, [disarmAreaDrawing, toggleLocationSelection]);

  return { contextMenuOverArea, handleMapClick, requestLocation };
}
