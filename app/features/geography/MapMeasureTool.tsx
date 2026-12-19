"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import parseGridScale from "@/app/lib/config/geography/parseGridScale";
import { useLeafletMap } from "@/app/modules/maps/hooks/useLeafletMap";
import { startMeasureSession } from "./measureSession";

interface MapMeasureToolProps {
  /**
   * Armed from `MapContextMenu`'s "measure" entry — `WorldMap` owns the
   * state and only arms it when the grid is configured and the image's
   * size is known (SPEC-015 §5: without a grid, measurement is unavailable).
   */
  isActive: boolean;
  gridColumns: number | null;
  gridScale: string | null;
  imageSize: { width: number; height: number } | null;
  onExit: () => void;
}

/**
 * The measurement banner plus the Leaflet session behind it
 * (`startMeasureSession`): distances are Euclidean in the map's own pixel
 * space, then squares, then the scale's metres — never haversine (TD-94).
 */
export default function MapMeasureTool({
  isActive,
  gridColumns,
  gridScale,
  imageSize,
  onExit,
}: MapMeasureToolProps) {
  const map = useLeafletMap();
  const t = useTranslations("geography.measure");
  const locale = useLocale();

  const scale = parseGridScale(gridScale);
  const imageWidth = imageSize?.width ?? null;

  useEffect(() => {
    if (
      !map ||
      !isActive ||
      scale === null ||
      gridColumns === null ||
      imageWidth === null
    ) {
      return;
    }
    let stop: (() => void) | null = null;
    let cancelled = false;
    // A `.then()` rather than an awaited async effect, like `WorldMap`'s
    // bootstrap effect (TD-64).
    import("leaflet")
      .then((leaflet) => {
        if (cancelled) return;
        stop = startMeasureSession(map, leaflet, {
          gridColumns,
          imageWidth,
          scale,
          locale,
          onExit,
        });
      })
      .catch((error: unknown) => {
        console.error("Failed to start measurement:", error);
      });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [map, isActive, scale, gridColumns, imageWidth, locale, onExit]);

  if (!isActive) return null;

  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 z-1000 flex items-center gap-2 rounded-lg bg-surface-raised px-3 py-2 text-sm text-ink border border-rule">
      <span>{t("hint")}</span>
      <button
        type="button"
        onClick={onExit}
        aria-label={t("exit")}
        title={t("exit")}
        className="rounded p-1 hover:bg-surface-alt"
      >
        <X className="size-4 text-ink-muted" />
      </button>
    </div>
  );
}
