import { describe, expect, it } from "vitest";

import richTextFirstLine from "./richTextFirstLine";

describe("richTextFirstLine (SPEC-039 §5.2.3)", () => {
  it("gives the first non-blank line as plain text", () => {
    expect(
      richTextFirstLine(
        "<p> </p><p>Il <strong>patto</strong> al molo</p><p>Poi</p>"
      )
    ).toBe("Il patto al molo");
  });

  it("gives null for no body or a blank one", () => {
    expect(richTextFirstLine(null)).toBeNull();
    expect(richTextFirstLine("<p> </p>")).toBeNull();
  });
});
