import { describe, expect, it } from "vitest";

import isCalendarDate from "./isCalendarDate";

describe("isCalendarDate", () => {
  it.each(["2026-12-17", "2024-02-29", "0001-01-01"])("accepts %s", (value) => {
    expect(isCalendarDate(value)).toBe(true);
  });

  it.each([
    "",
    "2026-02-30",
    "2025-02-29",
    "2026-13-01",
    "2026-2-3",
    "17/12/2026",
    "2026-12-17T00:00",
  ])("refuses %j", (value) => {
    expect(isCalendarDate(value)).toBe(false);
  });
});
