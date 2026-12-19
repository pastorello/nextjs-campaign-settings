import { describe, expect, it } from "vitest";

import { filterMapPlaces } from "./mapPlaceFilter";

const places = [
  { key: "a", title: "Valleferro", kindLabel: "Area", aliases: ["Ironvale"] },
  { key: "b", title: "Torre di guardia", kindLabel: "Luogo" },
];

describe("filterMapPlaces", () => {
  it("keeps everything for a blank query", () => {
    expect(filterMapPlaces(places, ["Kesh"], "  ")).toEqual({
      shown: places,
      shownUnplaced: ["Kesh"],
    });
  });

  it("matches titles case-insensitively", () => {
    const { shown } = filterMapPlaces(places, [], "TORRE");
    expect(shown.map((place) => place.key)).toEqual(["b"]);
  });

  it("matches a place by one of its other names", () => {
    const { shown } = filterMapPlaces(places, [], "iron");
    expect(shown.map((place) => place.key)).toEqual(["a"]);
  });

  it("filters the pool's titles too", () => {
    const { shownUnplaced } = filterMapPlaces([], ["Kesh", "Mora"], "mor");
    expect(shownUnplaced).toEqual(["Mora"]);
  });
});
