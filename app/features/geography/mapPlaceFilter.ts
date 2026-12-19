import type { MapPlaceListItem } from "./MapPlaceRows";

/**
 * The side list's filter — the same match as the context menu's pool
 * filter; a positioned place also matches by any one of its other names
 * (SPEC-043 §5.3). An empty query keeps everything.
 */
export function filterMapPlaces(
  places: MapPlaceListItem[],
  unplaced: string[],
  query: string
): { shown: MapPlaceListItem[]; shownUnplaced: string[] } {
  const needle = query.trim().toLowerCase();
  if (needle === "") return { shown: places, shownUnplaced: unplaced };
  const matches = (text: string) => text.toLowerCase().includes(needle);
  return {
    shown: places.filter(
      (place) => matches(place.title) || (place.aliases ?? []).some(matches)
    ),
    shownUnplaced: unplaced.filter(matches),
  };
}
