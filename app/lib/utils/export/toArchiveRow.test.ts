import { describe, expect, it } from "vitest";

import toArchiveRow, { pickColumns, toJson } from "./toArchiveRow";
import exportFields from "./exportFields";
import PageType from "@/app/lib/definitions/types/PageType";

describe("toArchiveRow (SPEC-033 T3)", () => {
  it("is the page's row, then the NPC's location", () => {
    const row = toArchiveRow(PageType.Npc, {
      id: 1,
      name: "Bea",
      zoneId: 4,
      poiId: null,
    });
    expect(Object.keys(row)).toEqual([
      ...exportFields(PageType.Npc),
      "zoneId",
      "poiId",
    ]);
    expect(row).toMatchObject({ zoneId: 4, poiId: null });
  });

  it("writes an unplaced record's location as null", () => {
    const row = toArchiveRow(PageType.Deity, { id: 1, name: "Sol" });
    expect(row).toMatchObject({ zoneId: null, poiId: null });
  });

  it("carries an inline collection's rows, an empty one as []", () => {
    const row = toArchiveRow(PageType.DhAdversary, {
      id: 2,
      name: "Wolf",
      experiences: [{ position: 1, name: "Tracker", bonus: 2 }],
      features: [],
    });
    expect(row.experiences).toEqual([
      { position: 1, name: "Tracker", bonus: 2 },
    ]);
    expect(row.features).toEqual([]);
  });
});

describe("toJson", () => {
  it("keeps nested plain JSON as it is", () => {
    const value = { a: [1, "two", { b: null }], c: true };
    expect(toJson(value, "x")).toEqual(value);
  });

  it.each([
    ["a Date", new Date()],
    ["NaN", Number.NaN],
    ["a Map", new Map()],
    ["a function", () => 1],
  ])("refuses %s rather than writing something else", (_name, value) => {
    expect(() => toJson({ inner: value }, "field")).toThrow('"field.inner"');
  });
});

describe("pickColumns", () => {
  it("keeps the listed columns in order, a missing one as null", () => {
    expect(pickColumns({ b: 2, a: 1, secret: "x" }, ["a", "b", "c"])).toEqual({
      a: 1,
      b: 2,
      c: null,
    });
  });
});
