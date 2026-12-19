"use client";

import { useCallback } from "react";
import type { NavigableChild } from "@/app/modules/maps/hooks/useNavigableChildren";
import type { POI } from "@/app/modules/maps/types/poi";

/**
 * The popover's "Modifica" and "Rimuovi" outcomes, which close it: the DM's
 * focus moves to the form (and a popover left open would be dismissed by
 * the first drag of a redraw anyway).
 *
 * A landmark's un-place refetches the unplaced pool only once the write has
 * landed: `unplacePOI` queues its mutation, and bumping the token as soon as
 * the queue accepts it re-reads the database too early (an e2e caught it).
 * `deletePOI` is optimistic, so nothing is awaited there.
 */
export function useLandmarkActions({
  closePopover,
  openPOIPanelForEdit,
  setEditingZone,
  unplacePOI,
  deletePOI,
  onPlacesChanged,
}: {
  closePopover: () => void;
  openPOIPanelForEdit: (poi: POI) => void;
  setEditingZone: (place: NavigableChild) => void;
  unplacePOI: (id: string) => Promise<void>;
  deletePOI: (id: string) => void;
  onPlacesChanged: () => void;
}) {
  const editLandmark = useCallback(
    (poi: POI) => {
      openPOIPanelForEdit(poi);
      closePopover();
    },
    [openPOIPanelForEdit, closePopover]
  );
  const editZone = useCallback(
    (place: NavigableChild) => {
      setEditingZone(place);
      closePopover();
    },
    [setEditingZone, closePopover]
  );
  const unplaceLandmark = useCallback(
    async (poi: POI) => {
      closePopover();
      await unplacePOI(poi.id);
      onPlacesChanged();
    },
    [unplacePOI, closePopover, onPlacesChanged]
  );
  const deleteLandmark = useCallback(
    (poi: POI) => {
      deletePOI(poi.id);
      closePopover();
    },
    [deletePOI, closePopover]
  );
  return { editLandmark, editZone, unplaceLandmark, deleteLandmark };
}
