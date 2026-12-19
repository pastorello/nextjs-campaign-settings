"use client";

import { useTranslations } from "next-intl";
import { MapControls } from "@/app/modules/maps/components/map/MapControls";
import MapOptionsButton from "@/app/features/geography/MapOptionsButton";
import MapGridToggle from "@/app/features/geography/MapGridToggle";
import MapGridOverlay from "@/app/features/geography/MapGridOverlay";
import MapMeasureTool from "@/app/features/geography/MapMeasureTool";
import type { WorldMapDialog } from "@/app/features/geography/hooks/useWorldMapPanels";

interface WorldMapControlsProps {
  hasMap: boolean;
  isRoot: boolean;
  readOnly: boolean;
  gridColumns: number | null;
  gridScale: string | null;
  imageSize: { width: number; height: number } | null;
  isGridVisible: boolean;
  markerCount: number;
  isMeasuring: boolean;
  onExitMeasure: () => void;
  onToggleGrid: () => void;
  onOpenDialog: (dialog: WorldMapDialog) => void;
  onClearMarkers: () => void;
}

/**
 * The controls over the map: zoom/reset/fullscreen with the DM's "administer
 * this map" menu above them (usability fix, 2026-08-17) and the grid toggle
 * below, the grid overlay (SPEC-015 T6), the measuring readout in the
 * map's own units (SPEC-015 T7, TD-94) and "clear temporary markers".
 *
 * Without a map image there is no grid surface (SPEC-015 §5). A player
 * toggles a grid the DM configured, but configures none (SPEC-022 T7). The
 * temporary markers are scratch pins for table talk, players included
 * (TD-86), so clearing them all is their only control besides "add".
 */
export default function WorldMapControls({
  hasMap,
  isRoot,
  readOnly,
  gridColumns,
  gridScale,
  imageSize,
  isGridVisible,
  markerCount,
  isMeasuring,
  onExitMeasure,
  onToggleGrid,
  onOpenDialog,
  onClearMarkers,
}: WorldMapControlsProps) {
  const t = useTranslations("geography.temporaryMarkers");
  const isGridConfigured = gridColumns !== null && gridScale !== null;
  return (
    <>
      <MapControls
        extraControls={
          readOnly ? undefined : (
            <MapOptionsButton
              hasMap={hasMap}
              isRoot={isRoot}
              onReplaceMap={() => onOpenDialog("upload")}
              onDeleteMap={() => onOpenDialog("delete")}
              onConfigureGrid={() => onOpenDialog("grid")}
              onReveal={() => onOpenDialog("reveal")}
            />
          )
        }
        belowZoomControls={
          hasMap && !(readOnly && !isGridConfigured) ? (
            <MapGridToggle
              isConfigured={isGridConfigured}
              isVisible={isGridVisible}
              onToggle={onToggleGrid}
              onConfigure={() => onOpenDialog("grid")}
            />
          ) : undefined
        }
      />
      <MapGridOverlay
        isVisible={isGridVisible}
        gridColumns={gridColumns}
        gridScale={gridScale}
        imageSize={imageSize}
      />
      <MapMeasureTool
        isActive={isMeasuring}
        gridColumns={gridColumns}
        gridScale={gridScale}
        imageSize={imageSize}
        onExit={onExitMeasure}
      />
      {markerCount > 0 && (
        <button
          type="button"
          onClick={onClearMarkers}
          className="absolute top-16 right-4 z-1000 flex items-center gap-2 rounded-lg bg-surface-raised px-3 py-2 text-sm font-medium text-ink border border-rule hover:bg-surface-alt transition-colors lg:top-4"
        >
          {t("clear", { count: markerCount })}
        </button>
      )}
    </>
  );
}
