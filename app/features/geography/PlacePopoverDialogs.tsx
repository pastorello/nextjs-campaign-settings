"use client";

import AttachEntityButton from "@/app/features/geography/AttachEntityButton";
import RemovePlaceDialog from "@/app/features/geography/RemovePlaceDialog";
import RemoveLandmarkDialog from "@/app/features/geography/RemoveLandmarkDialog";
import PlaceRevealDialog from "@/app/features/geography/PlaceRevealDialog";
import type { PlacePopoverDialog } from "@/app/features/geography/PlacePopoverActions";
import type { PopoverTarget } from "@/app/features/geography/PlacePopover";
import type { NavigableChild } from "@/app/modules/maps/hooks/useNavigableChildren";
import type { POI } from "@/app/modules/maps/types/poi";

/**
 * The dialogs the place popover's entries open.
 *
 * The attach control is pre-filled with the clicked zone — for a landmark,
 * its enclosing zone and the landmark itself — rather than the map in view.
 * A zone's "Rimuovi" is the same `RemovePlaceDialog` `MapOptionsButton`
 * opens for the map in view, retargeted and given the un-place outcome that
 * surface cannot offer; the root never gets a popover, so `isRoot` is
 * always false here. A landmark's is `RemoveLandmarkDialog`: a leaf, so
 * nothing reparents when it goes.
 */
export default function PlacePopoverDialogs({
  target,
  openDialog,
  parentId,
  parentTitle,
  onCloseDialog,
  onAttached,
  onUnplace,
  onDeleted,
  onUnplaceLandmark,
  onDeleteLandmark,
}: {
  target: PopoverTarget;
  openDialog: PlacePopoverDialog | null;
  parentId: number;
  parentTitle: string;
  onCloseDialog: () => void;
  onAttached: () => void;
  onUnplace: (place: NavigableChild) => void;
  onDeleted: () => void;
  onUnplaceLandmark: (poi: POI) => void;
  onDeleteLandmark: (poi: POI) => void;
}) {
  const title = target.kind === "zone" ? target.place.title : target.poi.title;
  return (
    <>
      <AttachEntityButton
        zoneId={target.kind === "zone" ? target.place.id : parentId}
        poiId={target.kind === "poi" ? target.poiId : null}
        isOpen={openDialog === "attach"}
        onClose={onCloseDialog}
        onAttached={onAttached}
      />
      {target.kind === "zone" && (
        <RemovePlaceDialog
          placeId={target.place.id}
          placeTitle={target.place.title}
          parentTitle={parentTitle}
          isRoot={false}
          isOpen={openDialog === "remove"}
          onClose={onCloseDialog}
          onUnplace={() => onUnplace(target.place)}
          onDeleted={onDeleted}
        />
      )}
      <PlaceRevealDialog
        kind={target.kind}
        placeId={target.kind === "zone" ? target.place.id : target.poiId}
        title={title}
        isOpen={openDialog === "reveal"}
        onClose={onCloseDialog}
      />
      {target.kind === "poi" && (
        <RemoveLandmarkDialog
          landmarkId={target.poiId}
          landmarkTitle={target.poi.title}
          parentTitle={parentTitle}
          isOpen={openDialog === "remove"}
          onClose={onCloseDialog}
          onUnplace={() => onUnplaceLandmark(target.poi)}
          onDelete={() => onDeleteLandmark(target.poi)}
        />
      )}
    </>
  );
}
