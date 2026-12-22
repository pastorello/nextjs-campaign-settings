import { describe, expect, it } from "vitest";

import validateParams from "./validateParams";

// TD-189: every integer list param lands in an `int4` column, or in a
// `skip` Prisma must fit in 64 bits, so it is a whole number within int4.
describe("validateParams", () => {
  it.each([
    ["0", 0],
    ["3", 3],
    ["2147483647", 2147483647],
    ["1.5", null],
    ["2147483648", null],
    ["1e20", null],
    ["-1", null],
    ["abc", null],
  ])("reads integer param %s as %s", (level, expected) => {
    expect(validateParams({ level }).level).toBe(expected);
    expect(validateParams({ id: level }).id).toBe(expected);
  });

  it.each([
    ["2", 2],
    ["2147483647", 2147483647],
    ["1.5", 1],
    ["2147483648", 1],
    ["1e20", 1],
    ["0", 1],
  ])("reads page %s as %s", (page, expected) => {
    expect(validateParams({ page }).page).toBe(expected);
  });
});
