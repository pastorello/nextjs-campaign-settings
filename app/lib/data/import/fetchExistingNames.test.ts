import { beforeEach, describe, expect, it, vi } from "vitest";

import DatabaseError from "@/app/lib/errors/DatabaseError";
import PageType from "@/app/lib/definitions/types/PageType";

const { npcFind, poiFind } = vi.hoisted(() => ({
  npcFind: vi.fn(),
  poiFind: vi.fn(),
}));
vi.mock("@/app/lib/connections/prisma", () => ({
  default: { npc: { findMany: npcFind }, poi: { findMany: poiFind } },
}));

import fetchExistingNames from "./fetchExistingNames";

describe("fetchExistingNames (SPEC-033 T4)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns the names each domain already has, once each and sorted", async () => {
    npcFind.mockResolvedValue([
      { name: "Bea" },
      { name: "Aldo" },
      { name: "Bea" },
    ]);
    poiFind.mockResolvedValue([{ title: "Well" }]);

    const result = await fetchExistingNames({
      [PageType.Npc]: ["Aldo", "Bea", "Aldo", "Cora"],
      landmarks: ["Well"],
    });

    expect(result).toEqual({ npc: ["Aldo", "Bea"], landmarks: ["Well"] });
    expect(npcFind).toHaveBeenCalledWith({
      where: { name: { in: ["Aldo", "Bea", "Cora"] } },
      select: { name: true },
    });
    expect(poiFind).toHaveBeenCalledWith({
      where: { title: { in: ["Well"] } },
      select: { title: true },
    });
  });

  it("queries nothing for an empty domain and leaves out one with no collision", async () => {
    npcFind.mockResolvedValue([]);
    expect(
      await fetchExistingNames({ [PageType.Npc]: ["Zed"], landmarks: [] })
    ).toEqual({});
    expect(poiFind).not.toHaveBeenCalled();
  });

  it("wraps a failed query as a database error", async () => {
    npcFind.mockRejectedValue(new Error("boom"));
    await expect(
      fetchExistingNames({ [PageType.Npc]: ["A"] })
    ).rejects.toBeInstanceOf(DatabaseError);
  });
});
