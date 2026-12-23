import { map, marker, tooltip } from "leaflet";
import { describe, expect, it } from "vitest";

import textLabel from "./textLabel";

const HOSTILE = '<img src="x" onerror="steal()"><b>Kang</b>';

describe("textLabel (TD-173)", () => {
  it("holds the text as it is, with no markup", () => {
    const label = textLabel(HOSTILE);
    expect(label.textContent).toBe(HOSTILE);
    expect(label.children).toHaveLength(0);
  });

  it("stays text in a real Leaflet tooltip", () => {
    const host = document.createElement("div");
    const leafletMap = map(host, { center: [0, 0], zoom: 1 });
    const pin = marker([0, 0]).addTo(leafletMap);
    pin.bindTooltip(
      tooltip({ permanent: true }).setContent(textLabel(HOSTILE))
    );

    const shown = host.querySelector(".leaflet-tooltip");
    expect(shown?.textContent).toBe(HOSTILE);
    expect(shown?.querySelector("img, b")).toBeNull();
    leafletMap.remove();
  });
});
