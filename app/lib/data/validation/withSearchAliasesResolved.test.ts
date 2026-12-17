import { describe, expect, it } from "vitest";

import withSearchAliasesResolved, {
  aliasesWithoutName,
} from "./withSearchAliasesResolved";

describe("withSearchAliasesResolved (SPEC-041 §5.1)", () => {
  it("drops an alias equal to the name, in any case, keeping the rest in order", () => {
    expect(
      withSearchAliasesResolved({
        name: "Palla di fuoco",
        searchAliases: "Fireball\nPALLA DI FUOCO\nBoule de feu",
      })
    ).toEqual({
      name: "Palla di fuoco",
      searchAliases: "Fireball\nBoule de feu",
    });
  });

  it("stores no aliases as null, the column's none", () => {
    expect(
      withSearchAliasesResolved({ name: "Aiuto", searchAliases: "" })
    ).toEqual({ name: "Aiuto", searchAliases: null });
    expect(
      withSearchAliasesResolved({ name: "Aiuto", searchAliases: "aiuto" })
    ).toEqual({ name: "Aiuto", searchAliases: null });
  });

  it("keeps every alias when the payload has no name to compare with", () => {
    expect(
      withSearchAliasesResolved({ id: 3, searchAliases: "Fireball" })
    ).toEqual({ id: 3, searchAliases: "Fireball" });
  });

  it("leaves a payload without aliases untouched", () => {
    const payload = { name: "Aiuto", description: "" };
    expect(withSearchAliasesResolved(payload)).toBe(payload);
  });
});

describe("aliasesWithoutName", () => {
  it("compares against the trimmed name", () => {
    expect(aliasesWithoutName("Fireball\nAiuto", "  Aiuto ")).toBe("Fireball");
  });
});
