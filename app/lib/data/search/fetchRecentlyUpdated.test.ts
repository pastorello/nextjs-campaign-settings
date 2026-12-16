import { beforeEach, describe, expect, it, vi } from "vitest";

import DatabaseError from "@/app/lib/errors/DatabaseError";

const MODELS = [
  "spells",
  "magicitems",
  "npc",
  "deities",
  "zone",
  "dhDomain",
  "dhDomainCard",
  "dhClass",
  "dhSubclass",
  "dhAncestry",
  "dhCommunity",
  "dhAdversary",
  "dhEnvironment",
  "dhWeapon",
  "dhArmor",
  "dhLoot",
] as const;

const { models } = vi.hoisted(() => {
  const models: Record<string, { findMany: ReturnType<typeof vi.fn> }> = {};
  return { models };
});
vi.mock("@/app/lib/connections/prisma", () => ({ default: models }));

// The search module's other imports reach Prisma-backed readers and the
// session; only `isSearchDomainInSystem` is used here.
vi.mock("@/app/lib/data/visibility/getVisibilityScope", () => ({
  default: vi.fn(),
}));

import fetchRecentlyUpdated, {
  RECENTLY_UPDATED_COUNT,
} from "./fetchRecentlyUpdated";

const at = (minutes: number) => new Date(Date.UTC(2026, 11, 16, 12, minutes));

describe("fetchRecentlyUpdated (SPEC-038 T4)", () => {
  beforeEach(() => {
    for (const model of MODELS) {
      models[model] = { findMany: vi.fn().mockResolvedValue([]) };
    }
  });

  it("merges the domains and keeps the five most recent, newest first", async () => {
    models.spells!.findMany.mockResolvedValue([
      { id: 1, name: "Palla di fuoco", updatedAt: at(50) },
      { id: 2, name: "Luce", updatedAt: at(10) },
    ]);
    models.npc!.findMany.mockResolvedValue([
      { id: 3, name: "Aldric", updatedAt: at(40) },
      { id: 4, name: "Mirela", updatedAt: at(5) },
    ]);
    models.zone!.findMany.mockResolvedValue([
      { id: 5, title: "Skreebar", updatedAt: at(45) },
      { id: 6, title: "Kang", updatedAt: at(20) },
    ]);

    const items = await fetchRecentlyUpdated("dnd5e");

    expect(items).toHaveLength(RECENTLY_UPDATED_COUNT);
    expect(items.map(({ domain, name }) => `${domain}:${name}`)).toEqual([
      "spells:Palla di fuoco",
      "places:Skreebar",
      "npc:Aldric",
      "places:Kang",
      "spells:Luce",
    ]);
  });

  it("reads only the route system's catalogues, never campaign material", async () => {
    await fetchRecentlyUpdated("dnd5e");

    expect(models.spells!.findMany).toHaveBeenCalled();
    expect(models.dhWeapon!.findMany).not.toHaveBeenCalled();
    // No reader exists for a campaign table at all.
    expect(models).not.toHaveProperty("campaign");

    await fetchRecentlyUpdated("daggerheart");
    expect(models.dhWeapon!.findMany).toHaveBeenCalled();
  });

  it("wraps a database failure", async () => {
    models.deities!.findMany.mockRejectedValue(new Error("down"));

    await expect(fetchRecentlyUpdated("dnd5e")).rejects.toBeInstanceOf(
      DatabaseError
    );
  });
});
