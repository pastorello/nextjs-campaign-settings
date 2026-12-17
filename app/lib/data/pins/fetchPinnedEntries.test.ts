import { beforeEach, describe, expect, it, vi } from "vitest";

import PageType from "@/app/lib/definitions/types/PageType";

const h = vi.hoisted(() => ({
  fetchPins: vi.fn(),
  spells: vi.fn(),
  npc: vi.fn(),
  factions: vi.fn(),
  weapons: vi.fn(),
  ancestry: vi.fn(),
  fieldOptions: vi.fn(),
  rosters: vi.fn(),
  communities: vi.fn(),
}));

// The readers this test does not drive still load: keep auth and the
// database out of reach.
vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/app/lib/connections/prisma", () => ({ default: {} }));
vi.mock("./fetchPins", () => ({ default: h.fetchPins }));
vi.mock("../spells/fetchFilteredSpells", () => ({
  fetchFilteredSpells: h.spells,
}));
vi.mock("../npc/fetchFilteredNpc", () => ({ fetchFilteredNpc: h.npc }));
vi.mock("../faction/fetchFilteredFactions", () => ({
  fetchFilteredFactions: h.factions,
}));
vi.mock("../dhWeapons/fetchFilteredDhWeapons", () => ({
  fetchFilteredDhWeapons: h.weapons,
}));
vi.mock("../maps/fetchDerivedAncestry", () => ({ default: h.ancestry }));
vi.mock("@/app/modules/maps/lib/utils/deriveEntityAncestry", () => ({
  toDerivedPlacements: (rows: unknown) => rows,
}));
vi.mock("../options/fetchFieldOptions", () => ({ default: h.fieldOptions }));
vi.mock("../faction/fetchFactionRosters", () => ({ default: h.rosters }));
vi.mock("../dhCommunities/fetchFactionCommunities", () => ({
  default: h.communities,
}));

import fetchPinnedEntries from "./fetchPinnedEntries";

const pin = (id: string, domain: PageType, recordId: number) => ({
  id,
  domain,
  recordId,
  position: 0,
  name: "",
});

/** A reader that returns the rows whose id the `id` param names. */
const readerOf = (rows: { id: number; name: string }[]) =>
  vi.fn((params: { id?: string }) =>
    Promise.resolve(rows.filter((row) => String(row.id) === params.id))
  );

describe("fetchPinnedEntries (SPEC-040 T4)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("reads each pin's record through its list reader, in the DM's order", async () => {
    h.fetchPins.mockResolvedValue([
      pin("p1", PageType.Spell, 4),
      pin("p2", PageType.Spell, 9),
    ]);
    h.spells.mockImplementation(
      readerOf([
        { id: 4, name: "Palla di fuoco" },
        { id: 9, name: "Luce" },
      ])
    );

    const entries = await fetchPinnedEntries("dnd5e");

    expect(h.spells).toHaveBeenCalledWith({ id: "4" });
    expect(entries).toEqual([
      {
        pinId: "p1",
        domain: PageType.Spell,
        item: { id: 4, name: "Palla di fuoco" },
      },
      { pinId: "p2", domain: PageType.Spell, item: { id: 9, name: "Luce" } },
    ]);
    // No NPC or faction pinned: their extras are not read.
    expect(h.ancestry).not.toHaveBeenCalled();
    expect(h.rosters).not.toHaveBeenCalled();
  });

  it("skips a pin whose record its reader no longer returns", async () => {
    h.fetchPins.mockResolvedValue([
      pin("p1", PageType.Spell, 4),
      pin("p2", PageType.DhWeapon, 3),
    ]);
    h.spells.mockImplementation(readerOf([]));
    h.weapons.mockImplementation(readerOf([{ id: 3, name: "Arpione" }]));

    const entries = await fetchPinnedEntries("daggerheart");

    expect(entries.map((entry) => entry.pinId)).toEqual(["p2"]);
  });

  it("gives an NPC its place and the faction options, as its list does", async () => {
    h.fetchPins.mockResolvedValue([pin("p1", PageType.Npc, 5)]);
    h.npc.mockImplementation(readerOf([{ id: 5, name: "Aldric" }]));
    h.ancestry.mockResolvedValue({ 5: { place: "Taverna" } });
    h.fieldOptions.mockResolvedValue([{ label: "Gilda", value: 1 }]);

    const [entry] = await fetchPinnedEntries("dnd5e");

    expect(h.ancestry).toHaveBeenCalledWith("npc");
    expect(entry).toEqual({
      pinId: "p1",
      domain: PageType.Npc,
      item: { id: 5, name: "Aldric" },
      placement: { place: "Taverna" },
      optionBundle: { faction: [{ label: "Gilda", value: 1 }] },
    });
  });

  it("gives a faction its roster, and its communities only under Daggerheart", async () => {
    h.factions.mockImplementation(readerOf([{ id: 2, name: "Gilda" }]));
    h.rosters.mockResolvedValue(new Map([[2, [{ id: 5, name: "Aldric" }]]]));
    h.communities.mockResolvedValue(new Map([[2, [{ id: 8, name: "Porto" }]]]));
    h.fetchPins.mockResolvedValue([pin("p1", PageType.Faction, 2)]);

    const [inFive] = await fetchPinnedEntries("dnd5e");
    expect(inFive).toEqual({
      pinId: "p1",
      domain: PageType.Faction,
      item: { id: 2, name: "Gilda" },
      roster: [{ id: 5, name: "Aldric" }],
    });
    expect(h.communities).not.toHaveBeenCalled();

    const [inDaggerheart] = await fetchPinnedEntries("daggerheart");
    expect(inDaggerheart).toMatchObject({
      communities: [{ id: 8, name: "Porto" }],
    });
  });
});
