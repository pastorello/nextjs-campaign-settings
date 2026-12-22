import { describe, expect, it } from "vitest";

import parseSerializedArray from "./parseSerializedArray";

describe("parseSerializedArray", () => {
  it("reads numbers and numeric strings, newest first, without duplicates", () => {
    expect(parseSerializedArray('[1,"0",1]')).toEqual([0, 1]);
  });

  it("reads an empty or non-array value as no ids", () => {
    expect(parseSerializedArray("")).toEqual([]);
    expect(parseSerializedArray("3")).toEqual([]);
  });

  // TD-189: the value is the URL's, and `?classes=abc` threw out of a
  // client component's render, so the list page showed its error boundary.
  it.each(["abc", "[1", "{"])("reads malformed JSON %s as no ids", (raw) => {
    expect(parseSerializedArray(raw)).toEqual([]);
  });
});
