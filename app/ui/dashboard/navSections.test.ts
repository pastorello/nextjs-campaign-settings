import { describe, expect, it } from "vitest";

import { PLAYER_PAGES } from "@/app/lib/auth/playerPages";
import {
  ACCOUNT_MENU_ITEMS,
  NAV_SECTIONS,
  currentNavLocation,
  editToggleFor,
  isNavItemShown,
  navSectionsFor,
} from "./navSections";

const keysOf = (sections: ReturnType<typeof navSectionsFor>) =>
  Object.fromEntries(
    sections.map((section) => [
      section.key,
      section.items.map((item) => item.key),
    ])
  );

describe("navSectionsFor", () => {
  it("gives a DM under dnd5e the 5e compendium and no encounters section", () => {
    expect(keysOf(navSectionsFor("dnd5e", false))).toEqual({
      campaign: ["home", "campaign"],
      world: [
        "geography",
        "history",
        "worldCalendar",
        "deities",
        "factions",
        "npc",
      ],
      compendium: ["spells", "magicItems", "treasure"],
      manage: ["accounts"],
    });
  });

  // ADR-0013 rule 4: never a link to a catalogue that is a 404 here.
  it("gives a DM under daggerheart its catalogues and the encounters section", () => {
    const sections = keysOf(navSectionsFor("daggerheart", false));

    expect(sections.compendium).toEqual([
      "dhClasses",
      "dhSubclasses",
      "dhDomains",
      "dhDomainCards",
      "dhAncestries",
      "dhCommunities",
    ]);
    expect(sections.encounters).toEqual([
      "dhAdversaries",
      "dhEnvironments",
      "dhWeapons",
      "dhArmor",
      "dhLoot",
    ]);
  });

  // SPEC-022 T7: a player is offered only the pages open to them.
  it("gives a player only PLAYER_PAGES, and drops a section left empty", () => {
    for (const system of ["dnd5e", "daggerheart"] as const) {
      const sections = navSectionsFor(system, true);
      for (const item of sections.flatMap((section) => section.items)) {
        expect(PLAYER_PAGES).toContain(item.href);
      }
      expect(sections.map((section) => section.key)).not.toContain("manage");
    }
    // SPEC-029 §9 decision 1: loot is handed out, so it stays the DM's.
    expect(keysOf(navSectionsFor("daggerheart", true)).encounters).toEqual([
      "dhWeapons",
      "dhArmor",
    ]);
  });

  it("keeps every page the old sidebar linked to", () => {
    const hrefs = NAV_SECTIONS.flatMap((section) =>
      section.items.flatMap((item) => [item.href, item.admin])
    ).concat(ACCOUNT_MENU_ITEMS.map((item) => item.href));
    for (const page of [
      "",
      "/campaign",
      "/deities",
      "/admin/deities",
      "/geography",
      "/spells",
      "/admin/spells",
      "/magicitems",
      "/npc",
      "/admin/npc",
      "/factions",
      "/treasures",
      "/domains",
      "/domain-cards",
      "/classes",
      "/admin/subclasses",
      "/ancestries",
      "/communities",
      "/adversaries",
      "/environments",
      "/weapons",
      "/armor",
      "/loot",
      "/credits",
      "/account",
      "/admin/accounts",
    ]) {
      expect(hrefs).toContain(page);
    }
  });
});

describe("isNavItemShown", () => {
  // SPEC-039 T3b: the DM keeps the diary on the campaign's "Note" tab.
  it("offers the diary to a player and not to a DM", () => {
    expect(keysOf(navSectionsFor("dnd5e", true)).campaign).toEqual([
      "home",
      "diary",
    ]);
    expect(keysOf(navSectionsFor("dnd5e", false)).campaign).not.toContain(
      "diary"
    );
  });

  it("hides the own-account page from a player and shows credits", () => {
    const [account, credits] = ACCOUNT_MENU_ITEMS;
    expect(isNavItemShown(account!, "dnd5e", true)).toBe(false);
    expect(isNavItemShown(credits!, "dnd5e", true)).toBe(true);
    expect(isNavItemShown(account!, "dnd5e", false)).toBe(true);
  });
});

describe("currentNavLocation", () => {
  const sections = navSectionsFor("dnd5e", false);
  const at = (pathname: string) => {
    const location = currentNavLocation(sections, "dnd5e", pathname);
    return location && [location.section, location.item.key];
  };

  it("finds a public list, its admin list and its new form", () => {
    expect(at("/dashboard/dnd5e/npc")).toEqual(["world", "npc"]);
    expect(at("/dashboard/dnd5e/admin/npc")).toEqual(["world", "npc"]);
    expect(at("/dashboard/dnd5e/admin/npc/new")).toEqual(["world", "npc"]);
  });

  it("prefers the longest path, so the world's history is not Geografia", () => {
    expect(at("/dashboard/dnd5e/world/history")).toEqual(["world", "history"]);
    expect(at("/dashboard/dnd5e/world")).toEqual(["world", "geography"]);
  });

  it("puts a campaign's and an adventure's pages under Campagna", () => {
    expect(at("/dashboard/dnd5e/campaign/3/calendar")).toEqual([
      "campaign",
      "campaign",
    ]);
    expect(at("/dashboard/dnd5e/adventure/7")).toEqual([
      "campaign",
      "campaign",
    ]);
  });

  it("matches the overview only exactly, and names no section elsewhere", () => {
    expect(at("/dashboard/dnd5e")).toEqual(["campaign", "home"]);
    expect(at("/dashboard/dnd5e/search")).toBeNull();
    expect(at("/dashboard/dnd5e/credits")).toBeNull();
    // A prefix of a path is not a match.
    expect(at("/dashboard/dnd5e/npcs")).toBeNull();
  });
});

describe("editToggleFor", () => {
  it("leads from a public list to its admin list and back (SPEC-037 §5.2)", () => {
    expect(editToggleFor("dnd5e", "/dashboard/dnd5e/spells")).toEqual({
      mode: "edit",
      href: "/dashboard/dnd5e/admin/spells",
    });
    expect(editToggleFor("dnd5e", "/dashboard/dnd5e/admin/spells")).toEqual({
      mode: "done",
      href: "/dashboard/dnd5e/spells",
    });
  });

  it("offers nothing on a page without a pair", () => {
    expect(editToggleFor("dnd5e", "/dashboard/dnd5e/admin/spells/new")).toBe(
      null
    );
    expect(editToggleFor("dnd5e", "/dashboard/dnd5e/geography")).toBe(null);
    expect(
      editToggleFor("daggerheart", "/dashboard/daggerheart/admin/subclasses")
    ).toBe(null);
  });
});
