"use client";

import { useContext } from "react";
import { useTranslations } from "next-intl";
import { MapContext } from "@/app/modules/maps/contexts/MapContext";

/**
 * MapLoadingSpinner component - Loading overlay during map initialization
 *
 * This component displays a loading spinner while the map is initializing.
 * It automatically fades out when the map is ready.
 *
 * Features:
 * - Centered loading spinner with backdrop
 * - Smooth fade-out transition when ready
 * - Modern animated ring design
 * - Gradient colors matching theme
 * - Informative loading text
 *
 * @example
 * ```tsx
 * <div className="relative w-full h-screen">
 *   <MapProvider>
 *     <LeafletMap>
 *       <LeafletTileLayer url={tileUrl} />
 *     </LeafletMap>
 *     <MapLoadingSpinner />
 *   </MapProvider>
 * </div>
 * ```
 */
export function MapLoadingSpinner() {
  // TD-95 — found while sweeping this file's neighbours after MapPOIPanel's
  // hardcoded copy: this one is also production-reachable, rendered by
  // `GeographyExplorer` on every `/dashboard/geography` load until the map
  // is ready.
  const t = useTranslations("geography");
  const context = useContext(MapContext);

  if (!context) {
    throw new Error("MapLoadingSpinner must be used within a MapProvider");
  }

  const { isReady } = context;

  // Don't render if map is ready
  if (isReady) {
    return null;
  }

  return (
    <div className="absolute inset-0 flex items-center justify-center bg-surface-raised/80 backdrop-blur-sm z-40 animate-in fade-in-0">
      <div className="flex flex-col items-center gap-4">
        {/* Animated spinner */}
        <div className="relative w-16 h-16">
          <div className="absolute inset-0 border-4 border-rule rounded-full" />
          <div className="absolute inset-0 border-4 border-transparent border-t-accent border-l-accent rounded-full animate-spin" />
        </div>

        {/* Loading text */}
        <p className="text-sm font-medium text-ink-muted animate-pulse">
          {t("loadingMap")}
        </p>
      </div>
    </div>
  );
}
