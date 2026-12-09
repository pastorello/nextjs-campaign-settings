/**
 * The selected place on the map (SPEC-035 §5.6): the marker or area whose
 * popover is open carries a second ring. Leaflet owns those elements, so the
 * state is a class on them, not a prop: each layer is tagged with a key when
 * it is drawn, and `useSelectedMapLayer` puts `SELECTED_CLASS` on the one
 * element whose key matches.
 */

/** The attribute a selectable layer's element carries its key in. */
export const MAP_KEY_ATTRIBUTE = "data-map-key";

/** The class the selected layer's element carries. */
export const SELECTED_CLASS = "is-selected";

/** A zone (marker or area): its row id. */
export function placeMapKey(placeId: number): string {
  return `place-${placeId}`;
}

/** A landmark: its stable client key (`POI.id`, never swapped — TD-108). */
export function landmarkMapKey(poiId: string): string {
  return `landmark-${poiId}`;
}

/** The slice of a Leaflet layer this needs — `Marker` and `Polygon` fit. */
export interface TaggableLayer {
  getElement(): Element | undefined;
}

/** Tag a layer already on the map, so the selection can find its element. */
export function tagMapLayer(layer: TaggableLayer, key: string): void {
  layer.getElement()?.setAttribute(MAP_KEY_ATTRIBUTE, key);
}

/**
 * Put `SELECTED_CLASS` on the element tagged `selectedKey` under `root`, and
 * take it off every other. `null` clears the selection.
 */
export function applySelection(root: ParentNode, selectedKey: string | null) {
  root.querySelectorAll(`[${MAP_KEY_ATTRIBUTE}]`).forEach((element) => {
    element.classList.toggle(
      SELECTED_CLASS,
      element.getAttribute(MAP_KEY_ATTRIBUTE) === selectedKey
    );
  });
}
