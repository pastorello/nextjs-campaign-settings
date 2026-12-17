import { describe, expect, it } from "vitest";
import { z } from "zod";

import toFieldErrors from "@/app/lib/data/validation/toFieldErrors";
import searchAliasesValidator, {
  SEARCH_ALIAS_MAX_LENGTH,
  SEARCH_ALIASES_MAX_COUNT,
  splitSearchAliases,
} from "./searchAliasesValidator";

const validator = searchAliasesValidator();

describe("splitSearchAliases (SPEC-041 §5.1)", () => {
  it("reads one alias per line, in the order written", () => {
    expect(splitSearchAliases("Fireball\nBoule de feu")).toEqual([
      "Fireball",
      "Boule de feu",
    ]);
  });

  it("trims each alias and drops blank lines", () => {
    expect(splitSearchAliases("  Fireball  \n\n   \r\n Feuerball\r\n")).toEqual(
      ["Fireball", "Feuerball"]
    );
  });

  it("drops a repeat in another case, keeping the first as written", () => {
    expect(splitSearchAliases("Fireball\nFIREBALL\nfireball")).toEqual([
      "Fireball",
    ]);
  });

  it("reads empty text as no aliases", () => {
    expect(splitSearchAliases("")).toEqual([]);
  });
});

describe("searchAliasesValidator (SPEC-041)", () => {
  it("returns the normalised text", () => {
    expect(validator.parse(" Fireball \n\nfireball\nBoule de feu")).toBe(
      "Fireball\nBoule de feu"
    );
  });

  it.each(["", "  \n \n", null])("reads %j as no aliases", (raw) => {
    expect(validator.safeParse(raw)).toEqual({ success: true, data: "" });
  });

  it("leaves a missing value missing", () => {
    expect(validator.safeParse(undefined)).toEqual({
      success: true,
      data: undefined,
    });
  });

  it(`accepts ${SEARCH_ALIASES_MAX_COUNT} aliases of ${SEARCH_ALIAS_MAX_LENGTH} characters`, () => {
    const aliases = Array.from({ length: SEARCH_ALIASES_MAX_COUNT }, (_, i) =>
      `${i}`.padEnd(SEARCH_ALIAS_MAX_LENGTH, "x")
    );
    expect(validator.parse(aliases.join("\n"))).toBe(aliases.join("\n"));
  });

  it("counts aliases after dropping blanks and repeats", () => {
    const aliases = Array.from(
      { length: SEARCH_ALIASES_MAX_COUNT },
      (_, i) => `alias ${i}`
    );
    const text = [...aliases, "", "ALIAS 0", "  "].join("\n");
    expect(validator.safeParse(text).success).toBe(true);
  });

  const fieldError = (raw: string) => {
    const result = z.object({ searchAliases: validator }).safeParse({
      searchAliases: raw,
    });
    expect(result.success).toBe(false);
    return result.success ? undefined : toFieldErrors(result.error);
  };

  it("refuses one alias too many as searchAliasesCount on the field", () => {
    const text = Array.from(
      { length: SEARCH_ALIASES_MAX_COUNT + 1 },
      (_, i) => `alias ${i}`
    ).join("\n");
    expect(fieldError(text)).toEqual({
      searchAliases: [{ key: "searchAliasesCount" }],
    });
  });

  it("refuses an alias one character too long as searchAliasTooLong on the field", () => {
    const text = `Fireball\n${"x".repeat(SEARCH_ALIAS_MAX_LENGTH + 1)}`;
    expect(fieldError(text)).toEqual({
      searchAliases: [{ key: "searchAliasTooLong" }],
    });
  });

  it("measures an alias after trimming it", () => {
    const text = `   ${"x".repeat(SEARCH_ALIAS_MAX_LENGTH)}   `;
    expect(validator.safeParse(text).success).toBe(true);
  });

  it("refuses a value that is not text", () => {
    expect(validator.safeParse(["Fireball"]).success).toBe(false);
  });
});
