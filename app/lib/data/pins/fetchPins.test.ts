import { beforeEach, describe, expect, it, vi } from "vitest";

import { auth } from "@/auth";
import { ForbiddenError } from "@/app/lib/auth/requireDm";
import { DM_ID, dmSession, pinDb as db, playerSession } from "./pins.testkit";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/app/lib/connections/prisma", async () => {
  const { pinDb } = await import("./pins.testkit");
  return { default: pinDb };
});

import fetchPins from "./fetchPins";
import fetchPinnedKeys from "./fetchPinnedKeys";

describe("fetchPins and fetchPinnedKeys (SPEC-040 T1)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue(dmSession);
    db.pin.findMany.mockResolvedValue([
      { id: "p1", domain: "npc", recordId: 5, position: 1 },
      { id: "p2", domain: "spells", recordId: 9, position: 2 },
      { id: "p3", domain: "spells", recordId: 4, position: 3 },
      { id: "p4", domain: "scenes", recordId: 1, position: 4 },
    ]);
    db.npc.findMany.mockResolvedValue([{ id: 5, name: "Aldric" }]);
    // Spell 9 was deleted by a path that left its pin.
    db.spells.findMany.mockResolvedValue([{ id: 4, name: "Fireball" }]);
  });

  it("returns the DM's pins in order with names, skipping missing records", async () => {
    const pins = await fetchPins("dnd5e");

    expect(db.pin.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: DM_ID, system: "dnd5e" },
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      })
    );
    expect(pins).toEqual([
      { id: "p1", domain: "npc", recordId: 5, position: 1, name: "Aldric" },
      {
        id: "p3",
        domain: "spells",
        recordId: 4,
        position: 3,
        name: "Fireball",
      },
    ]);
  });

  it("reads each pinned domain once, by id", async () => {
    await fetchPins("dnd5e");
    expect(db.spells.findMany).toHaveBeenCalledTimes(1);
    expect(db.spells.findMany).toHaveBeenCalledWith({
      where: { id: { in: [9, 4] } },
      select: { id: true, name: true },
    });
    expect(db.deities.findMany).not.toHaveBeenCalled();
  });

  it("gives the list pages the live keys and whether the list is full", async () => {
    expect(await fetchPinnedKeys("dnd5e")).toEqual({
      keys: ["npc:5", "spells:4"],
      full: false,
    });
  });

  it("returns nothing for an unknown system", async () => {
    expect(await fetchPins("pf2")).toEqual([]);
    expect(await fetchPinnedKeys("pf2")).toEqual({ keys: [], full: false });
    expect(db.pin.findMany).not.toHaveBeenCalled();
  });

  it("refuses a player's session", async () => {
    vi.mocked(auth).mockResolvedValue(playerSession);
    await expect(fetchPins("dnd5e")).rejects.toBeInstanceOf(ForbiddenError);
    await expect(fetchPinnedKeys("dnd5e")).rejects.toBeInstanceOf(
      ForbiddenError
    );
  });
});
