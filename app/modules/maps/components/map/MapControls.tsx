/* eslint-disable @typescript-eslint/no-unused-vars -- vendored maps module: useGeolocation outputs are scaffolding for a locate-me control not yet wired. See CLAUDE.md. */
"use client";

import { memo, useState, useEffect, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Plus, Minus, Maximize2, Minimize2 } from "lucide-react";
import { useMapControls } from "@/app/modules/maps/hooks/useMapControls";
import { useGeolocation } from "@/app/modules/maps/hooks/useGeolocation";

interface MapControlsProps {
  // A slot for domain-specific controls (e.g. `MapOptionsButton`) that
  // want to sit in the same bottom-right stack, stacked above the generic
  // zoom/reset/fullscreen buttons — kept out of this file to keep it
  // generic (`app/modules/maps/**` is domain-agnostic), sized to match its
  // siblings (`h-9 w-9`) by the caller.
  extraControls?: ReactNode;
  // Same contract as `extraControls`, different position: rendered directly
  // beneath the zoom cluster, for controls that belong beside zoom in/out
  // specifically (SPEC-015 §5's grid toggle). The caller supplies the
  // domain content and matches the sibling sizing (`h-9 w-9`); this file
  // only provides the spot.
  belowZoomControls?: ReactNode;
}

/**
 * MapControls - Map control buttons at bottom right
 * Includes: Location, Zoom In/Out, Reset View, Fullscreen
 *
 * Uses project's useMapControls hook for map interactions
 * Memoized to prevent unnecessary re-renders
 */
export const MapControls = memo(function MapControls({
  extraControls,
  belowZoomControls,
}: MapControlsProps) {
  const { map, zoomIn, zoomOut, toggleFullscreen, resetView } =
    useMapControls();
  const { locateUser, isLocating, isAvailable } = useGeolocation();
  const [isFullscreen, setIsFullscreen] = useState(false);
  // TD-95 — these four tooltips were still hardcoded English, the same
  // drift `MapPOIPanel` had, found while sweeping this file's neighbours.
  const t = useTranslations("geography.mapControls");

  // Listen for fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  return (
    <div className="absolute bottom-24 sm:bottom-8 right-4 flex flex-col items-center gap-2 z-[1000]">
      {extraControls}

      {/* Zoom Controls */}
      <div className="flex flex-col overflow-hidden rounded-lg bg-surface-raised border border-rule">
        <button
          onClick={zoomIn}
          disabled={!map}
          className="flex h-9 w-9 items-center justify-center border-b border-rule hover:bg-surface-alt disabled:opacity-50 disabled:cursor-not-allowed"
          title={t("zoomIn")}
          aria-label={t("zoomIn")}
        >
          <Plus className="h-5 w-5 text-ink-muted" />
        </button>
        <button
          onClick={zoomOut}
          disabled={!map}
          className="flex h-9 w-9 items-center justify-center hover:bg-surface-alt disabled:opacity-50 disabled:cursor-not-allowed"
          title={t("zoomOut")}
          aria-label={t("zoomOut")}
        >
          <Minus className="h-5 w-5 text-ink-muted" />
        </button>
      </div>

      {belowZoomControls}

      {/* Reset View Button */}
      <button
        onClick={resetView}
        disabled={!map}
        className="flex h-9 w-9 items-center justify-center rounded bg-surface-raised border border-rule hover:bg-surface-alt disabled:opacity-50 disabled:cursor-not-allowed"
        title={t("resetView")}
        aria-label={t("resetView")}
      >
        <svg
          className="h-5 w-5 text-ink-muted"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
          <path d="M21 3v5h-5" />
          <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
          <path d="M3 21v-5h5" />
        </svg>
      </button>

      {/* Fullscreen Button */}
      <button
        onClick={toggleFullscreen}
        className="flex h-9 w-9 items-center justify-center rounded bg-surface-raised border border-rule hover:bg-surface-alt"
        title={isFullscreen ? t("exitFullscreen") : t("enterFullscreen")}
        aria-label={isFullscreen ? t("exitFullscreen") : t("enterFullscreen")}
      >
        {isFullscreen ? (
          <Minimize2 className="h-5 w-5 text-ink-muted" />
        ) : (
          <Maximize2 className="h-5 w-5 text-ink-muted" />
        )}
      </button>
    </div>
  );
});

MapControls.displayName = "MapControls";
