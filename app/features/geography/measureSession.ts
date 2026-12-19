import type { CircleMarker, LeafletMouseEvent, Map, Polyline } from "leaflet";

import type GridScale from "@/app/lib/definitions/enums/geography/GridScale";
import { measureDistanceInMeters } from "@/app/modules/maps/lib/utils/grid";
import { formatMeters } from "@/app/modules/maps/lib/utils/formatDistance";

type Leaflet = typeof import("leaflet");
type LatLngTuple = [number, number];

export interface MeasureSessionOptions {
  gridColumns: number;
  imageWidth: number;
  scale: GridScale;
  locale: string;
  onExit: () => void;
}

// SPEC-035 §5.6 — rubric red through its token: a class on the SVG path
// beats the stroke/fill attributes Leaflet writes from its default `color`.
const TRACK_STYLE = {
  className: "stroke-accent",
  weight: 3,
  opacity: 0.9,
  interactive: false,
} as const;

const POINT_STYLE = {
  radius: 5,
  className: "stroke-accent fill-accent",
  weight: 2,
  fillOpacity: 0.8,
  interactive: false,
} as const;

function toTuple(event: LeafletMouseEvent): LatLngTuple {
  return [event.latlng.lat, event.latlng.lng];
}

/**
 * Click–track–click distance measurement on a Leaflet map (SPEC-015 §5
 * step 7): one click starts, the track follows the mouse, a second click
 * ends it with a marker labelled in the map's units, a further click
 * starts over, Esc exits. Returns the function that removes every layer
 * and listener it added.
 */
export function startMeasureSession(
  map: Map,
  leaflet: Leaflet,
  options: MeasureSessionOptions
): () => void {
  let start: LatLngTuple | null = null;
  let layers: (Polyline | CircleMarker)[] = [];
  let track: Polyline | null = null;

  const clearLayers = () => {
    layers.forEach((layer) => layer.remove());
    layers = [];
    track = null;
  };

  const addPoint = (event: LeafletMouseEvent) => {
    const marker = leaflet.circleMarker(event.latlng, POINT_STYLE).addTo(map);
    layers.push(marker);
    return marker;
  };

  const begin = (event: LeafletMouseEvent) => {
    clearLayers();
    start = toTuple(event);
    addPoint(event);
    track = leaflet.polyline([start, start], TRACK_STYLE).addTo(map);
    layers.push(track);
  };

  const finish = (from: LatLngTuple, event: LeafletMouseEvent) => {
    const point = toTuple(event);
    track?.setLatLngs([from, point]);
    const meters = measureDistanceInMeters(
      from,
      point,
      options.gridColumns,
      options.imageWidth,
      options.scale
    );
    const marker = addPoint(event);
    if (meters !== null) {
      marker
        .bindTooltip(formatMeters(meters, options.locale), {
          permanent: true,
          direction: "top",
        })
        .openTooltip();
    }
    start = null;
  };

  const handleClick = (event: LeafletMouseEvent) => {
    if (start === null) begin(event);
    else finish(start, event);
  };

  const handleMouseMove = (event: LeafletMouseEvent) => {
    if (start !== null) track?.setLatLngs([start, toTuple(event)]);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") options.onExit();
  };

  map.on("click", handleClick);
  map.on("mousemove", handleMouseMove);
  document.addEventListener("keydown", handleKeyDown);

  return () => {
    map.off("click", handleClick);
    map.off("mousemove", handleMouseMove);
    document.removeEventListener("keydown", handleKeyDown);
    clearLayers();
  };
}
