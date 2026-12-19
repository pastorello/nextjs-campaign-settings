import type { MapCorners } from "@/app/modules/maps/lib/utils/percentPosition";

/**
 * The displayed image's corners, for the place form's position fields
 * (SPEC-025). `useMapImageOverlay` hands back the literal two-corner form,
 * never an `L.LatLngBounds`; anything else means no image is loaded yet,
 * and the panel disables the fields with the reason.
 */
export default function toMapCorners(
  bounds: L.LatLngBoundsExpression
): MapCorners | null {
  if (!Array.isArray(bounds)) return null;
  const [southWest, northEast] = bounds;
  if (!southWest || !northEast) return null;
  return [
    [southWest[0], southWest[1]],
    [northEast[0], northEast[1]],
  ];
}
