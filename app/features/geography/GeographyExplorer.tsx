"use client";

import { ChevronUpIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import {
  MapErrorBoundary,
  MapLoadingSpinner,
} from "@/app/modules/maps/components/map";
import { MapProvider } from "@/app/modules/maps/contexts/MapContext";
import type RootPlace from "@/app/lib/definitions/interfaces/maps/RootPlace";
import PageHeader from "@/app/components/typography/PageHeader";
import WorldMap from "@/app/features/geography/WorldMap";
import type { PlaceStackEntry } from "@/app/modules/maps/lib/utils/toStackEntry";
import { Button } from "@/app/components/buttons/Button";
import { usePlaceStack } from "./hooks/usePlaceStack";

interface GeographyExplorerProps {
  root: RootPlace;
  /** Tree-wide count of places still undrawn (SPEC-007 T2), for `WorldMap`. */
  unpositionedCount: number;
  /** Of those, how many wait on a parent's missing map (TD-79). */
  blockedUnpositionedCount?: number | undefined;
  /** A root-to-place chain from a place search result (SPEC-011 T4). */
  initialStack?: PlaceStackEntry[] | undefined;
  /** A player's map (SPEC-022 T7): browse and read, change nothing. */
  readOnly?: boolean | undefined;
}

/**
 * The tree-navigation view backing the geography page (SPEC-004 §10 M7):
 * the place in view's map, with "up" anchored to the map (TD-83) so it
 * never scrolls away from the thing it acts on.
 */
export default function GeographyExplorer({
  root,
  unpositionedCount,
  blockedUnpositionedCount,
  initialStack,
  readOnly = false,
}: GeographyExplorerProps) {
  const t = useTranslations("geography");
  const {
    current,
    parent,
    isRoot,
    ancestorIds,
    descend,
    ascend,
    patchCurrent,
  } = usePlaceStack(root, initialStack);

  if (!current) return null;

  return (
    // `data-full-height` asks the dashboard layout for its thin margin
    // (SPEC-037 T5): the map fills the pane below the header, framed.
    <div data-full-height className="flex h-full flex-col overflow-hidden">
      <div className="mb-4 flex flex-none items-center gap-4">
        <PageHeader>{current.title}</PageHeader>
      </div>
      <div className="relative min-h-0 w-full flex-1 overflow-hidden rounded-lg border border-rule">
        {/* Anchored to the map itself, not the header row above it (TD-83)
            — the header can still scroll out of view inside the dashboard's
            own scroll container, and "up" is the only way out of a map
            once descended, so it can't live somewhere that scrolls away
            from the thing it acts on. */}
        {!isRoot && (
          <div className="absolute top-4 left-4 z-1000">
            <Button onClick={ascend}>
              {t("up")}
              <ChevronUpIcon className="size-7" />
            </Button>
          </div>
        )}
        <MapErrorBoundary>
          <MapProvider>
            <WorldMap
              parentId={current.id}
              ancestorIds={ancestorIds}
              placeTitle={current.title}
              parentTitle={parent?.title ?? ""}
              isRoot={isRoot}
              mapUrl={current.mapUrl}
              bounds={current.bounds}
              initialView={current.initialView}
              initialZoom={current.initialZoom}
              gridColumns={current.gridColumns}
              gridScale={current.gridScale}
              onDescend={descend}
              onMapChanged={(mapImage) =>
                patchCurrent({ mapUrl: `/api/maps/${mapImage}/image` })
              }
              onGridChanged={(gridColumns, gridScale) =>
                patchCurrent({ gridColumns, gridScale })
              }
              onDeleted={ascend}
              unpositionedCount={unpositionedCount}
              blockedUnpositionedCount={blockedUnpositionedCount ?? 0}
              readOnly={readOnly}
            />
            <MapLoadingSpinner />
          </MapProvider>
        </MapErrorBoundary>
      </div>
    </div>
  );
}
