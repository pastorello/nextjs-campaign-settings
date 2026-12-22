import { describe, expect, it } from "vitest";
import { NextResponse } from "next/server";

import parseIdParam from "./parseIdParam";

describe("parseIdParam", () => {
  it("reads a whole positive id", () => {
    expect(parseIdParam("7")).toBe(7);
    expect(parseIdParam("2147483647")).toBe(2147483647);
  });

  // TD-189: every record id is an `int4`; a larger one reached Postgres
  // (P2020) and came back as a 500 instead of a 400.
  it.each(["0", "1.5", "abc", "2147483648", "1e20"])(
    "answers %s with a 400",
    (raw) => {
      const result = parseIdParam(raw);

      expect(result).toBeInstanceOf(NextResponse);
      expect((result as NextResponse).status).toBe(400);
    }
  );
});
