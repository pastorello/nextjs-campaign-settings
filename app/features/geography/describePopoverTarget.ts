import type { EntityListTarget } from "@/app/features/geography/PlaceEntityList";
import type { PopoverTarget } from "@/app/features/geography/PlacePopover";
import type { NavigableChild } from "@/app/modules/maps/hooks/useNavigableChildren";
import type { POI } from "@/app/modules/maps/types/poi";

/** What the popover reads off its target, whichever kind it is. */
export interface PopoverTargetView {
  /** The zone, or `null` for a landmark. */
  place: NavigableChild | null;
  /** The landmark, or `null` for a zone. */
  poi: POI | null;
  title: string;
  description: string | null;
  lat: number;
  lng: number;
  entityListTarget: EntityListTarget;
}

export default function describePopoverTarget(
  target: PopoverTarget
): PopoverTargetView {
  if (target.kind === "zone") {
    const { place } = target;
    return {
      place,
      poi: null,
      title: place.title,
      description: place.description,
      lat: place.lat,
      lng: place.lng,
      entityListTarget: { zoneId: place.id },
    };
  }
  const { poi, poiId } = target;
  return {
    place: null,
    poi,
    title: poi.title,
    description: poi.description ?? null,
    lat: poi.lat,
    lng: poi.lng,
    entityListTarget: { poiId },
  };
}
