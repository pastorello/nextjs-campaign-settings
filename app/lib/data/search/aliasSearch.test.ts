import { beforeEach, describe, expect, it, vi } from "vitest";

import PageType from "@/app/lib/definitions/types/PageType";
import { hasSearchAliases } from "@/app/lib/config/pagesConfig";
import type VisibilityScope from "@/app/lib/data/visibility/VisibilityScope";

/**
 * SPEC-041 T3 — every list that has aliases searches them, in its rows and
 * in its count alike (TD-12: the two must agree). The readers are run for
 * real against a recording Prisma; the `where` each one sends is then
 * evaluated the way Postgres would (`ILIKE '%term%'` for `contains`), so
 * "fireball" is shown to find "Palla di fuoco" by its alias — not merely to
 * produce a clause of the expected shape.
 */

const calls = vi.hoisted(
  () => [] as { model: string; method: string; args: unknown }[]
);
vi.mock("@/app/lib/connections/prisma", () => ({
  default: new Proxy(
    {},
    {
      get: (_target, model: string) =>
        new Proxy(
          {},
          {
            get: (_t, method: string) => (args: unknown) => {
              calls.push({ model, method, args });
              return Promise.resolve(method === "count" ? 0 : []);
            },
          }
        ),
    }
  ),
}));

const scope = vi.hoisted((): { current: VisibilityScope } => ({
  current: { kind: "all" },
}));
vi.mock("@/app/lib/data/visibility/getVisibilityScope", () => ({
  default: () => Promise.resolve(scope.current),
}));

type Reader = (params: Promise<Record<string, string>>) => Promise<unknown>;

/** Each alias domain's model, list reader and count (SPEC-041 §5.4). */
const readers: Record<
  string,
  { model: string; list: () => Promise<Reader>; count: () => Promise<Reader> }
> = {
  [PageType.Spell]: {
    model: "spells",
    list: async () =>
      (await import("../spells/fetchFilteredSpells")).fetchFilteredSpells,
    count: async () =>
      (await import("../spells/getSpellsCount")).getSpellsCount,
  },
  [PageType.MagicItem]: {
    model: "magicitems",
    list: async () =>
      (await import("../magicitems/fetchFilteredMagicItems"))
        .fetchFilteredMagicItems,
    count: async () =>
      (await import("../magicitems/getMagicItemsCount")).getMagicItemsCount,
  },
  [PageType.Npc]: {
    model: "npc",
    list: async () =>
      (await import("../npc/fetchFilteredNpc")).fetchFilteredNpc,
    count: async () => (await import("../npc/getNpcCount")).getNpcCount,
  },
  [PageType.Deity]: {
    model: "deities",
    list: async () =>
      (await import("../deities/fetchFilteredDeities")).fetchFilteredDeities,
    count: async () =>
      (await import("../deities/getDeitiesCount")).getDeitiesCount,
  },
  [PageType.Faction]: {
    model: "faction",
    list: async () =>
      (await import("../faction/fetchFilteredFactions")).fetchFilteredFactions,
    count: async () =>
      (await import("../faction/getFactionsCount")).getFactionsCount,
  },
  [PageType.DhDomain]: {
    model: "dhDomain",
    list: async () =>
      (await import("../dhDomains/fetchFilteredDhDomains"))
        .fetchFilteredDhDomains,
    count: async () =>
      (await import("../dhDomains/getDhDomainsCount")).getDhDomainsCount,
  },
  [PageType.DhDomainCard]: {
    model: "dhDomainCard",
    list: async () =>
      (await import("../dhDomainCards/fetchFilteredDhDomainCards"))
        .fetchFilteredDhDomainCards,
    count: async () =>
      (await import("../dhDomainCards/getDhDomainCardsCount"))
        .getDhDomainCardsCount,
  },
  [PageType.DhClass]: {
    model: "dhClass",
    list: async () =>
      (await import("../dhClasses/fetchFilteredDhClasses"))
        .fetchFilteredDhClasses,
    count: async () =>
      (await import("../dhClasses/getDhClassesCount")).getDhClassesCount,
  },
  [PageType.DhSubclass]: {
    model: "dhSubclass",
    list: async () =>
      (await import("../dhSubclasses/fetchFilteredDhSubclasses"))
        .fetchFilteredDhSubclasses,
    count: async () =>
      (await import("../dhSubclasses/getDhSubclassesCount"))
        .getDhSubclassesCount,
  },
  [PageType.DhAncestry]: {
    model: "dhAncestry",
    list: async () =>
      (await import("../dhAncestries/fetchFilteredDhAncestries"))
        .fetchFilteredDhAncestries,
    count: async () =>
      (await import("../dhAncestries/getDhAncestriesCount"))
        .getDhAncestriesCount,
  },
  [PageType.DhCommunity]: {
    model: "dhCommunity",
    list: async () =>
      (await import("../dhCommunities/fetchFilteredDhCommunities"))
        .fetchFilteredDhCommunities,
    count: async () =>
      (await import("../dhCommunities/getDhCommunitiesCount"))
        .getDhCommunitiesCount,
  },
  [PageType.DhAdversary]: {
    model: "dhAdversary",
    list: async () =>
      (await import("../dhAdversaries/fetchFilteredDhAdversaries"))
        .fetchFilteredDhAdversaries,
    count: async () =>
      (await import("../dhAdversaries/getDhAdversariesCount"))
        .getDhAdversariesCount,
  },
  [PageType.DhEnvironment]: {
    model: "dhEnvironment",
    list: async () =>
      (await import("../dhEnvironments/fetchFilteredDhEnvironments"))
        .fetchFilteredDhEnvironments,
    count: async () =>
      (await import("../dhEnvironments/getDhEnvironmentsCount"))
        .getDhEnvironmentsCount,
  },
  [PageType.DhWeapon]: {
    model: "dhWeapon",
    list: async () =>
      (await import("../dhWeapons/fetchFilteredDhWeapons"))
        .fetchFilteredDhWeapons,
    count: async () =>
      (await import("../dhWeapons/getDhWeaponsCount")).getDhWeaponsCount,
  },
  [PageType.DhArmor]: {
    model: "dhArmor",
    list: async () =>
      (await import("../dhArmor/fetchFilteredDhArmor")).fetchFilteredDhArmor,
    count: async () =>
      (await import("../dhArmor/getDhArmorCount")).getDhArmorCount,
  },
  [PageType.DhLoot]: {
    model: "dhLoot",
    list: async () =>
      (await import("../dhLoot/fetchFilteredDhLoot")).fetchFilteredDhLoot,
    count: async () =>
      (await import("../dhLoot/getDhLootCount")).getDhLootCount,
  },
};

type Row = Record<string, unknown>;

/**
 * What Postgres returns for `where`, on the subset of Prisma's where
 * language these readers send. Anything else throws, so a clause this
 * evaluator does not understand cannot pass by being ignored.
 */
function matches(row: Row, where: unknown): boolean {
  return Object.entries(where as Row).every(([key, condition]) => {
    if (key === "AND") {
      return (condition as unknown[]).every((part) => matches(row, part));
    }
    if (key === "OR") {
      return (condition as unknown[]).some((part) => matches(row, part));
    }
    const value = row[key];
    if (typeof condition !== "object" || condition === null) {
      return value === condition;
    }
    if ("contains" in condition) {
      const term = String((condition as { contains: string }).contains);
      return (
        typeof value === "string" &&
        value.toLowerCase().includes(term.toLowerCase())
      );
    }
    if ("in" in condition) {
      return (condition as { in: unknown[] }).in.includes(value);
    }
    if ("some" in condition) {
      const { id } = (condition as { some: { id: number } }).some;
      return (value as number[]).includes(id);
    }
    throw new Error(`matches: no rule for ${key} ${JSON.stringify(condition)}`);
  });
}

const fireball: Row = {
  id: 1,
  name: "Palla di fuoco",
  searchAliases: "Fireball\nBoule de feu",
  revealedTo: [5],
};
const frost: Row = {
  id: 2,
  name: "Raggio di gelo",
  searchAliases: null,
  revealedTo: [5],
};

/** The `where` of the reader's query on its own model. */
function listWhere(model: string): unknown {
  const call = calls.find((c) => c.model === model && c.method === "findMany");
  return (call?.args as { where: unknown }).where;
}

/** The `where` of the filtered count — the count call that has one. */
function countWhere(model: string): unknown {
  const filtered = calls.filter(
    (c) =>
      c.model === model &&
      c.method === "count" &&
      (c.args as { where?: object } | undefined)?.where !== undefined
  );
  return (filtered.at(-1)?.args as { where: unknown }).where;
}

const aliasDomains = Object.keys(readers) as PageType[];

describe("alias search in the lists and their counts (SPEC-041 T3)", () => {
  beforeEach(() => {
    calls.length = 0;
    scope.current = { kind: "all" };
  });

  it("covers exactly the pages that carry aliases", () => {
    expect(
      Object.values(PageType).filter((pageType) => hasSearchAliases(pageType))
    ).toEqual(expect.arrayContaining(aliasDomains));
    expect(
      Object.values(PageType).filter((pageType) => hasSearchAliases(pageType))
    ).toHaveLength(aliasDomains.length);
  });

  it.each(aliasDomains)(
    "the %s list and its count find a record by an alias",
    async (pageType) => {
      const { model, list, count } = readers[pageType]!;
      const params = Promise.resolve({ query: "fireb" });
      await (
        await list()
      )(params);
      await (
        await count()
      )(Promise.resolve({ query: "fireb" }));

      for (const where of [listWhere(model), countWhere(model)]) {
        expect(matches(fireball, where)).toBe(true);
        expect(matches(frost, where)).toBe(false);
      }
    }
  );

  it.each(aliasDomains)(
    "the %s list and its count still find a record by its name",
    async (pageType) => {
      const { model, list, count } = readers[pageType]!;
      await (
        await list()
      )(Promise.resolve({ query: "PALLA" }));
      await (
        await count()
      )(Promise.resolve({ query: "PALLA" }));

      for (const where of [listWhere(model), countWhere(model)]) {
        expect(matches(fireball, where)).toBe(true);
        expect(matches(frost, where)).toBe(false);
      }
    }
  );

  it("a term spanning two aliases finds nothing", async () => {
    const { fetchFilteredSpells } =
      await import("../spells/fetchFilteredSpells");
    await fetchFilteredSpells(Promise.resolve({ query: "fireball boule" }));

    expect(matches(fireball, listWhere("spells"))).toBe(false);
  });

  it("the treasure list, which has no aliases, still searches the name alone", async () => {
    expect(hasSearchAliases(PageType.Treasure)).toBe(false);
    const { fetchFilteredTreasures } =
      await import("../treasure/fetchFilteredTreasures");
    await fetchFilteredTreasures(Promise.resolve({ query: "oro" }));

    expect(listWhere("treasure")).toEqual({
      name: { contains: "oro", mode: "insensitive" },
    });
  });

  // SPEC-041 §5.5: the alias sits inside the reader's own `where`, beside the
  // scope, so it cannot widen what a player sees.
  const revealedOneByOne = [
    PageType.Npc,
    PageType.Deity,
    PageType.Faction,
    PageType.MagicItem,
  ];

  it.each(revealedOneByOne)(
    "a player does not find a hidden %s by its alias",
    async (pageType) => {
      const player: VisibilityScope = {
        kind: "campaign",
        campaignId: 5,
        zones: new Set(),
        pois: new Set(),
      };
      scope.current = player;
      const { model, list, count } = readers[pageType]!;
      await (
        await list()
      )(Promise.resolve({ query: "fireball" }));
      await (
        await count()
      )(Promise.resolve({ query: "fireball" }));

      const hidden = { ...fireball, revealedTo: [] };
      for (const where of [listWhere(model), countWhere(model)]) {
        expect(matches(fireball, where)).toBe(true);
        expect(matches(hidden, where)).toBe(false);
      }
    }
  );

  // `buildLocationWhere` spreads its own `OR` into a player's where for the
  // "no known place" filter; the alias clause is nested so that one cannot
  // replace it and turn the search off.
  it.each([PageType.Npc, PageType.Deity])(
    "the %s search survives a player's unknown-place filter",
    async (pageType) => {
      scope.current = {
        kind: "campaign",
        campaignId: 5,
        zones: new Set(),
        pois: new Set(),
      };
      const { model, list, count } = readers[pageType]!;
      const params = { query: "fireball", zoneId: "none" };
      await (
        await list()
      )(Promise.resolve(params));
      await (
        await count()
      )(Promise.resolve(params));

      const unplaced = { zoneId: null };
      for (const where of [listWhere(model), countWhere(model)]) {
        expect(matches({ ...fireball, ...unplaced }, where)).toBe(true);
        expect(matches({ ...frost, ...unplaced }, where)).toBe(false);
      }
    }
  );
});
