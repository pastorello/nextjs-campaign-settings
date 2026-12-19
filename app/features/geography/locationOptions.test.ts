import { describe, expect, it } from "vitest";

import { NO_PLACE, toPlaceId, toPlaceOptions } from "./locationOptions";

describe("toPlaceOptions", () => {
  it("leads with the none entry", () => {
    expect(toPlaceOptions([{ id: 4, title: "Valleferro" }], "Nessuno")).toEqual(
      [
        { value: NO_PLACE, label: "Nessuno" },
        { value: 4, label: "Valleferro" },
      ]
    );
  });
});

describe("toPlaceId", () => {
  it("reads none as null and anything else as a number", () => {
    expect(toPlaceId(NO_PLACE)).toBeNull();
    expect(toPlaceId("7")).toBe(7);
  });
});
