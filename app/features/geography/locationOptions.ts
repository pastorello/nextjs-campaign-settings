import type ZoneOption from "@/app/lib/definitions/interfaces/maps/ZoneOption";
import type { ResolvedOption } from "@/app/lib/definitions/types/SelectOption";

/** The "none" entry's value: no zone, or no landmark. */
export const NO_PLACE = 0;

/**
 * A place select's options, led by "none". "None" is what lets the DM clear
 * an assignment here, which TD-93's one-location rule needs before an
 * entity can move.
 */
export function toPlaceOptions(
  places: ZoneOption[],
  noneLabel: string
): ResolvedOption[] {
  return [
    { value: NO_PLACE, label: noneLabel },
    ...places.map((place) => ({ value: place.id, label: place.title })),
  ];
}

/** A select's value back to an id, or `null` for "none". */
export function toPlaceId(value: unknown): number | null {
  const id = Number(value);
  return id === NO_PLACE ? null : id;
}
