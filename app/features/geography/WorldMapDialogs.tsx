"use client";

import MapUploadControl from "@/app/features/geography/MapUploadControl";
import RemovePlaceDialog from "@/app/features/geography/RemovePlaceDialog";
import MapGridConfigPanel from "@/app/features/geography/MapGridConfigPanel";
import PlaceRevealDialog from "@/app/features/geography/PlaceRevealDialog";
import type { WorldMapDialog } from "@/app/features/geography/hooks/useWorldMapPanels";

/**
 * The dialogs `MapOptionsButton` opens on the place in view: its map
 * (SPEC-007 T1), its removal (SPEC-010 T3, never for the root), its grid
 * (SPEC-015 T5) and which campaigns see it (SPEC-022 T7, the only way to
 * the root's).
 */
export default function WorldMapDialogs({
  parentId,
  placeTitle,
  parentTitle,
  isRoot,
  hasMap,
  readOnly,
  gridColumns,
  gridScale,
  imageSize,
  openDialog,
  onCloseDialog,
  onMapChanged,
  onDeleted,
  onGridChanged,
}: {
  parentId: number;
  placeTitle: string;
  parentTitle: string;
  isRoot: boolean;
  hasMap: boolean;
  readOnly: boolean;
  gridColumns: number | null;
  gridScale: string | null;
  imageSize: { width: number; height: number } | null;
  openDialog: WorldMapDialog | null;
  onCloseDialog: () => void;
  onMapChanged: (mapImage: string) => void;
  onDeleted: () => void;
  onGridChanged: (gridColumns: number, gridScale: string) => void;
}) {
  return (
    <>
      <MapUploadControl
        placeId={parentId}
        hasMap={hasMap}
        isOpen={openDialog === "upload"}
        onClose={onCloseDialog}
        onMapChanged={onMapChanged}
      />
      <RemovePlaceDialog
        placeId={parentId}
        placeTitle={placeTitle}
        parentTitle={parentTitle}
        isRoot={isRoot}
        isOpen={openDialog === "delete"}
        onClose={onCloseDialog}
        onDeleted={onDeleted}
      />
      <MapGridConfigPanel
        placeId={parentId}
        isOpen={openDialog === "grid"}
        onClose={onCloseDialog}
        gridColumns={gridColumns}
        gridScale={gridScale}
        imageSize={imageSize}
        onSaved={onGridChanged}
      />
      {!readOnly && (
        <PlaceRevealDialog
          kind="zone"
          placeId={parentId}
          title={placeTitle}
          isOpen={openDialog === "reveal"}
          onClose={onCloseDialog}
        />
      )}
    </>
  );
}
