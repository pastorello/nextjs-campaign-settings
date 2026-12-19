"use client";

import { useRef, useState } from "react";

import describePopoverTarget from "@/app/features/geography/describePopoverTarget";
import PlacePopoverActions, {
  OpenMapButton,
  type PlacePopoverDialog,
} from "@/app/features/geography/PlacePopoverActions";
import PlacePopoverDetails, {
  PlacePopoverHeader,
} from "@/app/features/geography/PlacePopoverDetails";
import PlacePopoverDialogs from "@/app/features/geography/PlacePopoverDialogs";
import { usePopoverAnchor } from "@/app/features/geography/hooks/usePopoverAnchor";
import { usePopoverFocus } from "@/app/features/geography/hooks/usePopoverFocus";
import type { NavigableChild } from "@/app/modules/maps/hooks/useNavigableChildren";
import type { POI } from "@/app/modules/maps/types/poi";
import type { FocusReturnTarget } from "@/app/modules/maps/lib/utils/keyboardActivation";

/**
 * What the popover is anchored to (T7) — a navigable zone (marker or drawn
 * area, `useNavigableChildren`) or a landmark POI (`usePOIManager`). Each
 * carries its click source's own shape rather than a normalised common one:
 * the two overlap (id/title/description/lat/lng) but aren't identical — a
 * zone has a `mapImage` to open and a position to clear, a landmark has
 * neither (§5's landmark flow) — and forcing a shared shape would either
 * lose those fields or fake them.
 */
export type PopoverTarget =
  | { kind: "zone"; place: NavigableChild }
  /**
   * `poiId` is the landmark's database id, resolved by `usePOIManager` and
   * carried here rather than derived from `poi.id` (TD-108). `POI.id` is a
   * client key the hook deliberately never swaps for the real one, so on a
   * landmark created in this session it is `poi-<timestamp>-<random>` and
   * `Number()` on it is `NaN` — which Prisma serialises to `null`, turning
   * the entity query into `WHERE "poiId" IS NULL` and listing every
   * unattached NPC and deity as present here. Carrying the resolved id
   * makes that state unrepresentable at this boundary instead of relying on
   * each consumer to convert correctly.
   */
  | { kind: "poi"; poi: POI; poiId: number };

interface PlacePopoverProps {
  target: PopoverTarget;
  /**
   * Set when the popover was opened from the keyboard (TD-133): the marker
   * or area that was activated. Focus then moves to the popover's first
   * action, and returns here on close. `null`/absent for a click.
   */
  returnFocusTo?: FocusReturnTarget | null;
  /**
   * The place currently being viewed — this popover's target's own parent.
   * Named in the zone deletion dialog's reparent message (T6); pre-fills
   * the attach control's Zone step for a landmark (T7), whose own `POI`
   * shape carries no `zoneId` of its own (`usePOIManager` scopes POIs to
   * this id instead).
   */
  parentId: number;
  parentTitle: string;
  onClose: () => void;
  onOpenMap: (place: NavigableChild) => void;
  /**
   * "Rimuovi dalla mappa" — the answer SPEC-023's dialog gives back when
   * the DM picks the outcome that destroys nothing (T5's un-place, reached
   * through the one question rather than through an entry of its own since
   * 2026-09-24). The mutation and its refetch/count bookkeeping are
   * `WorldMap`'s, the same split as `onOpenMap`. Zone only — a landmark's
   * own un-place is `onUnplaceLandmark` below.
   */
  onUnplace: (place: NavigableChild) => void;
  /**
   * "Elimina definitivamente" (T6) succeeded — `WorldMap` closes the
   * popover and drops its marker, the same bookkeeping `onUnplace` does,
   * since the place this popover is anchored to no longer exists. Zone
   * only — a landmark's own deletion is `onDeleteLandmark` below.
   */
  onDeleted: () => void;
  /**
   * "Modifica" (TD-104) — opens `ZoneEditPanel` for this place: its name,
   * its description and its area in one surface. One entry rather than a
   * "Modifica area" moved across plus a rename bolted on later, decided by
   * the DM on 2026-08-30. Delegates entirely, like `onEditLandmark` below
   * and for the same reason: the panel is a single instance `WorldMap`
   * owns, and the area half needs the map this popover sits on top of.
   */
  onEditZone: (place: NavigableChild) => void;
  /**
   * "Modifica" (T7) — opens `MapPOIPanel`'s existing edit form for this
   * landmark, pre-filled (TD-85's remainder, finally reachable). The panel
   * is a single shared instance owned by `WorldMap`, not something this
   * popover can mount a second copy of the way T6 embeds `RemovePlaceDialog`
   * — so unlike deletion, this delegates entirely rather than embedding
   * anything.
   */
  onEditLandmark: (poi: POI) => void;
  /**
   * A player's popover (SPEC-022 T7): the place's description, entities and
   * "Apri mappa", with none of the entries that change the world.
   */
  readOnly?: boolean;
  /**
   * "Rimuovi dalla mappa" for a landmark (SPEC-017 T10) — the same act as
   * `onUnplace` above, on the other table, and since SPEC-023 reached
   * through the same one question. Separate rather than widened because
   * the two mutations are separate: a landmark's position lives in `poi`,
   * and its marker is `usePOIManager`'s to drop, not
   * `placesRefetchToken`'s.
   */
  onUnplaceLandmark: (poi: POI) => void;
  /**
   * "Elimina definitivamente" for a landmark — `usePOIManager.deletePOI`.
   * §5's "deleting and re-creating a landmark is cheap" was the reasoning
   * for shipping this unconfirmed; the DM decided otherwise (TD-140,
   * 2026-09-18), and SPEC-023 then folded that confirmation into
   * `RemoveLandmarkDialog`'s one question. `WorldMap` still owns the
   * mutation, so this delegates as before — only the asking moved.
   */
  onDeleteLandmark: (poi: POI) => void;
}

/**
 * The place popover (SPEC-016): anchored to the marker or area the DM
 * clicked (`usePopoverAnchor`), it shows the place (`PlacePopoverDetails`),
 * the DM's entries (`PlacePopoverActions`) and "Apri mappa" for a zone, and
 * opens one dialog at a time (`PlacePopoverDialogs`). `target.kind` decides
 * which entries render and which id the lists and dialogs are given.
 *
 * Editing delegates to `WorldMap`, which owns the single `ZoneEditPanel` and
 * `MapPOIPanel` and `usePOIManager`'s mutations; removing is a dialog
 * embedded here, whose outcomes' bookkeeping (closing the popover, dropping
 * the marker) bubbles up through `onUnplace`/`onDeleted` and their landmark
 * twins. A successful attach bumps the entity list's refresh key.
 */
export default function PlacePopover({
  target,
  returnFocusTo = null,
  parentId,
  parentTitle,
  onClose,
  onOpenMap,
  onUnplace,
  onDeleted,
  onEditZone,
  onEditLandmark,
  readOnly = false,
  onUnplaceLandmark,
  onDeleteLandmark,
}: PlacePopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const openMapRef = useRef<HTMLDivElement>(null);
  const [openDialog, setOpenDialog] = useState<PlacePopoverDialog | null>(null);
  const [entitiesRefreshKey, setEntitiesRefreshKey] = useState(0);

  const { place, poi, title, description, lat, lng, entityListTarget } =
    describePopoverTarget(target);

  const screenPosition = usePopoverAnchor({ lat, lng, popoverRef, onClose });
  usePopoverFocus({
    returnFocusTo,
    isPositioned: screenPosition !== null,
    actionsRef,
    openMapRef,
    popoverRef,
  });

  if (!screenPosition) return null;

  return (
    <div
      ref={popoverRef}
      // SPEC-035 §5.3: the map's place panel is a featured card — the
      // double frame (page ground, then rule) instead of a drop shadow.
      className="absolute z-1100 w-72 rounded-lg border border-rule bg-surface-raised p-3 text-ink shadow-[0_0_0_4px_var(--color-surface),0_0_0_5px_var(--color-rule)]"
      style={{ left: screenPosition.x, top: screenPosition.y }}
      role="dialog"
      aria-label={title}
    >
      <PlacePopoverHeader
        title={title}
        aliases={place?.searchAliases}
        onClose={onClose}
      />

      <PlacePopoverDetails
        place={place}
        title={title}
        description={description}
        entityListTarget={entityListTarget}
        entitiesRefreshKey={entitiesRefreshKey}
        readOnly={readOnly}
      />

      {!readOnly && (
        <PlacePopoverActions
          ref={actionsRef}
          place={place}
          poi={poi}
          onOpenDialog={setOpenDialog}
          onEditZone={onEditZone}
          onEditLandmark={onEditLandmark}
        />
      )}

      {place && (
        <OpenMapButton ref={openMapRef} place={place} onOpenMap={onOpenMap} />
      )}

      <PlacePopoverDialogs
        target={target}
        openDialog={openDialog}
        parentId={parentId}
        parentTitle={parentTitle}
        onCloseDialog={() => setOpenDialog(null)}
        onAttached={() => setEntitiesRefreshKey((key) => key + 1)}
        onUnplace={onUnplace}
        onDeleted={onDeleted}
        onUnplaceLandmark={onUnplaceLandmark}
        onDeleteLandmark={onDeleteLandmark}
      />
    </div>
  );
}
