import { describe, expect, it } from "vitest";

import { PINNABLE_DOMAINS } from "@/app/lib/definitions/types/PinnableDomain";
import { isPinnableIn, pinKey } from "./pinnableDomains";

describe("isPinnableIn (SPEC-040 §5.1)", () => {
  const pinnable = (system: "dnd5e" | "daggerheart") =>
    PINNABLE_DOMAINS.filter((domain) => isPinnableIn(domain, system)).sort();

  it("lets 5e pin spells, magic items, NPCs, deities and factions", () => {
    expect(pinnable("dnd5e")).toEqual(
      ["deities", "factions", "magicitems", "npc", "spells"].sort()
    );
  });

  it("lets Daggerheart pin its catalogues, stat blocks and the shared world", () => {
    expect(pinnable("daggerheart")).toEqual(
      [
        "adversaries",
        "armor",
        "deities",
        "domain-cards",
        "environments",
        "factions",
        "loot",
        "npc",
        "weapons",
      ].sort()
    );
  });

  it("keys a pinned record by domain and id", () => {
    expect(pinKey(PINNABLE_DOMAINS[0], 7)).toBe("spells:7");
  });
});
