import { describe, expect, it } from "vitest";

import matchedAlias from "./matchedAlias";

describe("matchedAlias (SPEC-041 T4)", () => {
  it("returns the alias when only an alias contains the term", () => {
    expect(matchedAlias("fireb", "Palla di fuoco", "Fireball")).toBe(
      "Fireball"
    );
  });

  it("returns nothing when the name contains the term, alias or not", () => {
    expect(matchedAlias("palla", "Palla di fuoco", "Fireball")).toBeUndefined();
    expect(
      matchedAlias("fire", "Fire bolt", "Firebolt\nDardo di fuoco")
    ).toBeUndefined();
  });

  it("matches case-insensitively", () => {
    expect(matchedAlias("FIREBALL", "Palla di fuoco", "fireball")).toBe(
      "fireball"
    );
  });

  it("returns the first matching alias in written order", () => {
    expect(
      matchedAlias("boule", "Palla di fuoco", "Fireball\nBoule de feu\nBoule")
    ).toBe("Boule de feu");
  });

  it("does not match a term spanning two aliases", () => {
    expect(
      matchedAlias("ball\nboule", "Palla di fuoco", "Fireball\nBoule de feu")
    ).toBeUndefined();
    expect(
      matchedAlias("fireball boule", "Palla di fuoco", "Fireball\nBoule")
    ).toBeUndefined();
  });

  it("returns nothing for a record with no aliases or an empty term", () => {
    expect(matchedAlias("fire", "Palla di fuoco", null)).toBeUndefined();
    expect(matchedAlias("fire", "Palla di fuoco", undefined)).toBeUndefined();
    expect(matchedAlias("", "Palla di fuoco", "Fireball")).toBeUndefined();
  });
});
