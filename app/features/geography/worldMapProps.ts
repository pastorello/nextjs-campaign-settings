import type { NavigableChild } from "@/app/modules/maps/hooks/useNavigableChildren";

/** What `GeographyExplorer` hands the map of the place in view. */
export interface WorldMapProps {
  parentId: number;
  // This map's own ancestor chain, itself included — `GeographyExplorer`'s
  // navigation stack, which is exactly that (SPEC-017 T8). Used to leave
  // out of the pool the places that contain this map: T5 refuses them at
  // the mutation, and offering a row only to reject it is worse than not
  // offering it.
  ancestorIds: number[];
  /** The place currently being viewed — named in the delete confirmation. */
  placeTitle: string;
  // Where this place's children/landmarks reparent to on delete (SPEC-010
  // T3) — the previous entry in `GeographyExplorer`'s navigation stack.
  // Meaningless (and unused) when `isRoot` is true, since the control isn't
  // rendered then.
  parentTitle: string;
  // The one zone with `parentId: null` (SPEC-010 rule 1) — withholds
  // `RemovePlaceDialog` entirely rather than rendering it disabled.
  isRoot: boolean;
  mapUrl: string;
  bounds: L.LatLngBoundsExpression;
  initialView: L.LatLngExpression;
  initialZoom: number;
  // The stored grid configuration for the place currently being viewed
  // (SPEC-015 §6), both null until the DM sets one — carried on the stack
  // entry like `mapUrl` is.
  gridColumns: number | null;
  gridScale: string | null;
  onDescend: (child: NavigableChild) => void;
  // The place currently being viewed just got a map, or had its map
  // replaced (SPEC-007 T1) — `GeographyExplorer` owns the stack of places
  // being viewed, so it patches the current entry rather than this
  // component re-fetching anything.
  onMapChanged: (mapImage: string) => void;
  // The place currently being viewed just got its grid configured
  // (SPEC-015 T5) — same patch-the-stack shape as `onMapChanged`.
  onGridChanged: (gridColumns: number, gridScale: string) => void;
  // The place currently being viewed was just deleted (SPEC-010 T3) —
  // `GeographyExplorer` pops it off the navigation stack.
  onDeleted: () => void;
  // Tree-wide, not scoped to the place in view — how many places anywhere
  // in the campaign still have no position (SPEC-007 T2's
  // `countUnpositionedPlaces`). Used to be its own header label in
  // `GeographyExplorer`; TD-85 moved it here, beside the context menu's
  // "Posiziona luogo" entry, since a number with no action attached to it
  // was noise (DM, 2026-08-18). Reused as-is, not recomputed per place —
  // see the context menu's own prop comment for why that's still correct.
  unpositionedCount: number;
  // Of `unpositionedCount`, how many are unpositioned because their own
  // parent has no map yet rather than simply not being drawn on one that
  // exists (TD-79, `countBlockedUnpositionedPlaces`). Optional, defaulting
  // to 0: every test call site but the real page can omit it, and the
  // sublabel text is unchanged from before TD-79 when it's 0.
  blockedUnpositionedCount?: number;
  /**
   * A player's map (SPEC-022 T7): the places, landmarks, popovers, grid and
   * measuring, with no way to change anything. Every write is refused by
   * its action anyway; this keeps the controls that would only be refused
   * off the screen.
   */
  readOnly?: boolean;
}
