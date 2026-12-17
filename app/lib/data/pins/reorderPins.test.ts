import { beforeEach, describe, expect, it, vi } from "vitest";

import { auth } from "@/auth";
import { ForbiddenError, UnauthorizedError } from "@/app/lib/auth/requireDm";
import { DM_ID, dmSession, pinDb as db, playerSession } from "./pins.testkit";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/app/lib/connections/prisma", async () => {
  const { pinDb } = await import("./pins.testkit");
  return { default: pinDb };
});

import reorderPins from "./reorderPins";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
const C = "00000000-0000-4000-8000-00000000000c";
const FOREIGN = "00000000-0000-4000-8000-0000000000ff";

describe("reorderPins (SPEC-040 T1)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue(dmSession);
    db.$transaction.mockImplementation((ops: Promise<unknown>[]) =>
      Promise.all(ops)
    );
    db.pin.update.mockResolvedValue({});
    db.pin.findMany.mockResolvedValue([
      { id: A, domain: "spells", recordId: 1, position: 1 },
      { id: B, domain: "npc", recordId: 2, position: 2 },
      { id: C, domain: "spells", recordId: 3, position: 3 },
    ]);
    db.spells.findMany.mockResolvedValue([
      { id: 1, name: "a" },
      { id: 3, name: "c" },
    ]);
    db.npc.findMany.mockResolvedValue([{ id: 2, name: "b" }]);
  });

  it("refuses an unauthenticated request without writing", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    await expect(reorderPins("dnd5e", [A])).rejects.toBeInstanceOf(
      UnauthorizedError
    );
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it("refuses a player without writing", async () => {
    vi.mocked(auth).mockResolvedValue(playerSession);
    await expect(reorderPins("dnd5e", [A])).rejects.toBeInstanceOf(
      ForbiddenError
    );
  });

  it("rewrites positions 1-indexed in the given order, reading only the DM's list", async () => {
    const result = await reorderPins("dnd5e", [C, A, B]);

    expect(result).toEqual({ ok: true });
    expect(db.pin.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: DM_ID, system: "dnd5e" } })
    );
    expect(db.pin.update).toHaveBeenNthCalledWith(1, {
      where: { id: C },
      data: { position: 1 },
    });
    expect(db.pin.update).toHaveBeenNthCalledWith(3, {
      where: { id: B },
      data: { position: 3 },
    });
  });

  it("refuses a foreign pin id", async () => {
    const result = await reorderPins("dnd5e", [A, B, FOREIGN]);
    expect(result).toEqual({
      ok: false,
      errors: { orderedIds: [{ key: "pinOrderMismatch" }] },
    });
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it("refuses a duplicate id even when the length matches", async () => {
    const result = await reorderPins("dnd5e", [A, A, B]);
    expect(result.ok).toBe(false);
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it("orders only the pins whose record exists", async () => {
    db.spells.findMany.mockResolvedValue([{ id: 1, name: "a" }]);
    expect(await reorderPins("dnd5e", [B, A])).toEqual({ ok: true });
    expect(db.pin.update).toHaveBeenCalledTimes(2);
  });

  it("refuses a malformed id list or system with field errors", async () => {
    const empty = await reorderPins("dnd5e", []);
    expect(!empty.ok && empty.errors.orderedIds).toBeDefined();
    const system = await reorderPins("pf2", [A]);
    expect(!system.ok && system.errors.system).toBeDefined();
    expect(db.pin.findMany).not.toHaveBeenCalled();
  });
});
