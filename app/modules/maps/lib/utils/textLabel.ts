/**
 * An element holding `text` as plain text, for a Leaflet tooltip or popup.
 *
 * Leaflet writes string content with `innerHTML`, so a place titled
 * `<img src=x onerror=…>` would run in the browser of everyone who opens the
 * map (TD-173). It appends an element as it is. One call per layer: a node
 * has only one parent.
 */
export default function textLabel(text: string): HTMLElement {
  const label = document.createElement("span");
  label.textContent = text;
  return label;
}
