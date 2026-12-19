import { describe, expect, it } from "vitest";

import headerFilterOptions from "./headerFilterOptions";

const t = (key: string) => key;

describe("headerFilterOptions", () => {
  it("reads a table-backed field's rows from the bundle", () => {
    const rows = [{ value: 4, label: "Guardiano" }];
    expect(headerFilterOptions("classId", { dhClass: rows }, t)).toEqual(rows);
  });

  it("gives none when the bundle lacks the table", () => {
    expect(headerFilterOptions("classId", {}, t)).toEqual([]);
  });

  it("resolves a field's static options", () => {
    expect(headerFilterOptions("level", undefined, t).length).toBeGreaterThan(
      0
    );
  });

  it("gives none for a field without options", () => {
    expect(headerFilterOptions("name", undefined, t)).toEqual([]);
  });
});
