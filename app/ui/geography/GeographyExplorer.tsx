"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";

import {
  MapErrorBoundary,
  MapLoadingSpinner,
} from "@/app/modules/maps/components/map";
import { MapProvider } from "@/app/modules/maps/contexts/MapContext";
import type { NavigableChild } from "@/app/modules/maps/hooks/useNavigableChildren";
import type RootPlace from "@/app/lib/definitions/interfaces/maps/RootPlace";
import IconType from "@/app/ui/buttons/BaseButton/IconType";
import PageHeader from "@/app/ui/typography/PageHeader";
import WorldMap from "@/app/ui/geography/WorldMap";
import toStackEntry, {
  type PlaceStackEntry,
} from "@/app/modules/maps/lib/utils/toStackEntry";
import { Button } from "@/app/components/buttons/Button";
import Icon from "@/app/ui/components/Icon";

export type { PlaceStackEntry };

/**
 * The tree-navigation view backing `/dashboard/geography` (SPEC-004 §10 M7),
 * replacing the hardcoded four-map switcher. Owns the "which place is
 * currently being viewed" stack that M4's create-world flow and M5's panel
 * work (once it ships) both need `parentId` for — the "up" button pops it,
 * clicking a navigable pin (via `WorldMap`/`useNavigableChildren`) pushes.
 *
 * A stack, not a fetched ancestor chain: full breadcrumbs are explicitly not
 * MVP (SPEC-004 §10 M7), so "how did I get here" only needs to be undone one
 * step at a time, which the DM's own navigation already remembers.
 */
export default function GeographyExplorer({
  root,
  unpositionedCount,
  blockedUnpositionedCount,
  initialStack,
  readOnly = false,
}: {
  root: RootPlace;
  // Tree-wide, not scoped to the place in view (SPEC-007 T2) — how much of
  // the world is still undrawn. Passed straight through to `WorldMap`,
  // which shows it beside the context menu's "Posiziona luogo" entry
  // (TD-85) rather than as a header label here — a number with no action
  // attached to it was noise (DM, 2026-08-18).
  unpositionedCount: number;
  // Of the total above, how many are blocked on a parent's missing map
  // rather than simply not yet drawn (TD-79). Optional, defaulting to 0,
  // because that category is unreachable through today's UI — see
  // `countBlockedUnpositionedPlaces`'s own comment — so every caller other
  // than the real page can safely omit it.
  blockedUnpositionedCount?: number;
  // A pre-built root-to-place chain (SPEC-011 T4), from a cross-entity
  // place search result — landing the DM directly on that place's own map
  // with the full "up" trail already in place, rather than at the root.
  // Absent (the default) preserves today's behaviour exactly: start at
  // `[root]`.
  initialStack?: PlaceStackEntry[];
  // A player's map (SPEC-022 T7): browse and read, change nothing.
  readOnly?: boolean;
}) {
  const t = useTranslations("geography");
  const [stack, setStack] = useState<PlaceStackEntry[]>(
    initialStack ?? [toStackEntry(root)]
  );
  const current = stack[stack.length - 1] ?? stack[0];

  // The stack *is* the ancestor chain of the place in view, itself last —
  // which is exactly the set of places that must not be offered as
  // placeable here (SPEC-017 T8): each of them contains this map, so
  // placing one onto it would cut its own subtree off the root (T5).
  // Memoised because `WorldMap` uses it in a dependency array.
  const ancestorIds = useMemo(() => stack.map((entry) => entry.id), [stack]);

  // The address bar names the place in view (TD-82), so a map can be
  // linked, bookmarked and reopened after a reload: the page's `?place=`
  // read path (SPEC-011 T4) rebuilds this exact stack from it. The root
  // carries no param, which also clears one the page fell back from.
  // `replaceState`, not `pushState`, by the DM's choice: back leaves the map
  // instead of walking it hop by hop — "up" already climbs the tree, and
  // after a search deep link history and tree would disagree. Native
  // history calls sync with the Next.js router without a server round trip.
  const currentId = current?.id;
  const isRoot = stack.length === 1;
  useEffect(() => {
    if (currentId === undefined) return;
    const params = new URLSearchParams(window.location.search);
    if (isRoot) params.delete("place");
    else params.set("place", String(currentId));
    const query = params.toString();
    window.history.replaceState(
      null,
      "",
      query ? `?${query}` : window.location.pathname
    );
  }, [currentId, isRoot]);

  const handleDescend = (child: NavigableChild) => {
    setStack((prev) => [...prev, toStackEntry(child)]);
  };

  const handleAscend = () => {
    setStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  };

  // The place currently being viewed was just deleted (SPEC-010 T3) — same
  // as "up," since a deleted place can no longer be viewed and its
  // reparented children now belong on the parent's map, which is what
  // popping the stack already lands the DM on (§5 step 4).
  const handleDeleted = handleAscend;

  // The place currently being viewed just got a map, or had its map
  // replaced (SPEC-007 T1) — patch the top of the stack in place rather than
  // re-fetching; `mapBounds`/`mapInitialView`/`mapInitialZoom` are untouched
  // by design (re-cropping is out of scope, SPEC-007 §3).
  const handleMapChanged = (mapImage: string) => {
    setStack((prev) => {
      const last = prev[prev.length - 1];
      if (!last) return prev;
      return [
        ...prev.slice(0, -1),
        { ...last, mapUrl: `/api/maps/${mapImage}/image` },
      ];
    });
  };

  // The place currently being viewed just got its grid configured
  // (SPEC-015 T5) — same patch-in-place shape as `handleMapChanged`, and
  // for the same reason: this component owns the stack, so it updates the
  // current entry rather than `WorldMap` re-fetching anything.
  const handleGridChanged = (gridColumns: number, gridScale: string) => {
    setStack((prev) => {
      const last = prev[prev.length - 1];
      if (!last) return prev;
      return [...prev.slice(0, -1), { ...last, gridColumns, gridScale }];
    });
  };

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
        {stack.length > 1 && (
          <div className="absolute top-4 left-4 z-1000">
            <Button onClick={handleAscend}>
              {t("up")}
              <Icon iconType={IconType.chevronUp} />
            </Button>
          </div>
        )}
        <MapErrorBoundary>
          <MapProvider>
            <WorldMap
              parentId={current.id}
              ancestorIds={ancestorIds}
              placeTitle={current.title}
              parentTitle={
                stack.length > 1 ? stack[stack.length - 2]!.title : ""
              }
              isRoot={stack.length === 1}
              mapUrl={current.mapUrl}
              bounds={current.bounds}
              initialView={current.initialView}
              initialZoom={current.initialZoom}
              gridColumns={current.gridColumns}
              gridScale={current.gridScale}
              onDescend={handleDescend}
              onMapChanged={handleMapChanged}
              onGridChanged={handleGridChanged}
              onDeleted={handleDeleted}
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
