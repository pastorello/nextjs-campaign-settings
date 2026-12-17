import { describe, expect, it } from "vitest";

import { describePageMetaInvariants } from "./pageMetaInvariants.testkit";
import pageMetaFields from "./pageMetaFields";

// The three fields common to every domain, declared directly on this file
// rather than in a per-domain meta object — the rest of pageMetaFields is
// already exercised through the domain suites it aggregates.
describePageMetaInvariants("pageMetaFields (base fields)", {
  id: pageMetaFields.id,
  name: pageMetaFields.name,
  description: pageMetaFields.description,
  searchAliases: pageMetaFields.searchAliases,
});

describe("searchAliases (SPEC-041 §7)", () => {
  it("displays the aliases joined by commas, and nothing for none", () => {
    expect(
      pageMetaFields.searchAliases.getDatum("Fireball\nBoule de feu")
    ).toBe("Fireball, Boule de feu");
    expect(pageMetaFields.searchAliases.getDatum(null)).toBe("");
  });

  it("is not DM-only: players see a record's aliases like its name", () => {
    expect("dmOnly" in pageMetaFields.searchAliases).toBe(false);
  });
});
