"use client";

import type DerivedPlacement from "@/app/lib/definitions/interfaces/maps/DerivedPlacement";
import PageType from "@/app/lib/definitions/types/PageType";
import AssignLocationButton from "./AssignLocationButton";
import PlaceMapLink from "./PlaceMapLink";

/**
 * Where a record sits in the world tree, derived from its pin (SPEC-004 §5):
 * the clickable location, "Sconosciuta" when nobody placed it yet
 * (SPEC-007 T3), and the shortcut to the place on its map (SPEC-026).
 */
export default function PlacementControls({
  pageType,
  entityId,
  placement,
  label,
  placeLabel = label,
}: {
  pageType: PageType.Npc | PageType.Deity;
  entityId: number;
  placement: DerivedPlacement | undefined;
  /** The location as shown, and the button's text. */
  label: string;
  /** The place's own name for the map link, when `label` says more. */
  placeLabel?: string | undefined;
}) {
  return (
    <>
      <AssignLocationButton
        pageType={pageType}
        entityId={entityId}
        currentZoneId={placement?.zoneId ?? null}
        currentPoiId={placement?.poiId ?? null}
        currentLocationLabel={label}
        variant="text"
      />
      {placement?.zoneId != null && (
        <PlaceMapLink zoneId={placement.zoneId} placeLabel={placeLabel} />
      )}
    </>
  );
}
