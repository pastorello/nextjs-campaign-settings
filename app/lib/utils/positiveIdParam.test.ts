import { describe, expect, it } from "vitest";

import positiveIdParam from "./positiveIdParam";

describe("positiveIdParam", () => {
  it("reads a whole positive id, the first of several", () => {
    expect(positiveIdParam("7")).toBe(7);
    expect(positiveIdParam(["8", "9"])).toBe(8);
    expect(positiveIdParam("2147483647")).toBe(2147483647);
  });

  // TD-189: the ids it reads are `int4` columns; a larger one reached
  // Postgres (P2020) and crashed the page.
  it.each([undefined, "0", "1.5", "abc", "2147483648", "99999999999999999999"])(
    "reads %s as no id",
    (raw) => {
      expect(positiveIdParam(raw)).toBeNull();
    }
  );
});
