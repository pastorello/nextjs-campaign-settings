import { describe, expect, it } from "vitest";

import searchExcerpt, { SEARCH_EXCERPT_LENGTH } from "./searchExcerpt";

describe("searchExcerpt (SPEC-038 T3)", () => {
  it("is undefined with no description", () => {
    expect(searchExcerpt(null)).toBeUndefined();
    expect(searchExcerpt(undefined)).toBeUndefined();
    expect(searchExcerpt("")).toBeUndefined();
    expect(searchExcerpt("<p> </p>")).toBeUndefined();
  });

  it("drops the markup and keeps a short description whole", () => {
    expect(
      searchExcerpt("<p>Una <strong>palla</strong> di fuoco.</p><p>Brucia.</p>")
    ).toBe("Una palla di fuoco. Brucia.");
  });

  it("cuts a long one at a word, with an ellipsis", () => {
    const words = Array.from({ length: 60 }, (_, i) => `parola${i}`).join(" ");
    const excerpt = searchExcerpt(words)!;

    expect(excerpt.endsWith("…")).toBe(true);
    expect(excerpt.length).toBeLessThanOrEqual(SEARCH_EXCERPT_LENGTH + 1);
    // Every word in it is whole.
    for (const word of excerpt.slice(0, -1).split(" ")) {
      expect(words.split(" ")).toContain(word);
    }
  });
});
