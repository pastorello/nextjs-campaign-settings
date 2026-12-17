import { beforeEach, describe, expect, it, vi } from "vitest";

import { auth } from "@/auth";
import { Prisma } from "@/generated/prisma/client";
import { ForbiddenError, UnauthorizedError } from "@/app/lib/auth/requireDm";
import { DM_ID, dmSession, pinDb as db, playerSession } from "./pins.testkit";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/app/lib/connections/prisma", async () => {
  const { pinDb } = await import("./pins.testkit");
  return { default: pinDb };
});

import pinRecord from "./pinRecord";

/** `count` live spell pins, ids 101.. */
function livePins(count: number) {
  const pins = Array.from({ length: count }, (_, i) => ({
    id: `pin-${i}`,
    domain: "spells",
    recordId: 101 + i,
    position: i + 1,
  }));
  db.pin.findMany.mockResolvedValue(pins);
  db.spells.findMany.mockImplementation(
    (args: { where: { id: { in: number[] } } }) =>
      args.where.id.in
        .filter((id) => (id >= 101 && id < 101 + count) || id === 7)
        .map((id) => ({ id, name: `Spell ${id}` }))
  );
}

describe("pinRecord (SPEC-040 T1)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue(dmSession);
    livePins(0);
    db.pin.aggregate.mockResolvedValue({ _max: { position: 2 } });
    db.pin.create.mockResolvedValue({});
  });

  it("refuses an unauthenticated request without writing", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    await expect(pinRecord("dnd5e", "spells", 7)).rejects.toBeInstanceOf(
      UnauthorizedError
    );
    expect(db.pin.create).not.toHaveBeenCalled();
  });

  it("refuses a player without writing", async () => {
    vi.mocked(auth).mockResolvedValue(playerSession);
    await expect(pinRecord("dnd5e", "spells", 7)).rejects.toBeInstanceOf(
      ForbiddenError
    );
    expect(db.pin.create).not.toHaveBeenCalled();
  });

  it("pins a record at the bottom of the DM's list for that system", async () => {
    const result = await pinRecord("dnd5e", "spells", 7);

    expect(result).toEqual({ ok: true });
    expect(db.pin.aggregate).toHaveBeenCalledWith({
      where: { userId: DM_ID, system: "dnd5e" },
      _max: { position: true },
    });
    expect(db.pin.create).toHaveBeenCalledWith({
      data: {
        userId: DM_ID,
        system: "dnd5e",
        domain: "spells",
        recordId: 7,
        position: 3,
      },
    });
  });

  it("starts an empty list at position 1", async () => {
    db.pin.aggregate.mockResolvedValue({ _max: { position: null } });
    await pinRecord("dnd5e", "spells", 7);
    expect(db.pin.create.mock.calls[0]).toEqual([
      { data: expect.objectContaining({ position: 1 }) as unknown },
    ]);
  });

  it.each(["campaign", "scenes", "places", "treasures", "domains"])(
    "refuses the non-pinnable domain %s with a field error",
    async (domain) => {
      const result = await pinRecord("dnd5e", domain, 7);
      expect(result.ok).toBe(false);
      expect(!result.ok && result.errors.domain).toBeDefined();
      expect(db.pin.create).not.toHaveBeenCalled();
    }
  );

  it("refuses a domain outside the system's list on `domain`", async () => {
    const result = await pinRecord("dnd5e", "adversaries", 7);
    expect(result).toEqual({
      ok: false,
      errors: { domain: [{ key: "pinWrongSystem" }] },
    });
    expect(db.pin.create).not.toHaveBeenCalled();
  });

  it("refuses an unknown system with a field error", async () => {
    const result = await pinRecord("pf2", "npc", 7);
    expect(!result.ok && result.errors.system).toBeDefined();
  });

  it("refuses a record that does not exist", async () => {
    const result = await pinRecord("dnd5e", "spells", 999);
    expect(result).toEqual({
      ok: false,
      errors: { recordId: [{ key: "pinRecordNotFound" }] },
    });
    expect(db.pin.create).not.toHaveBeenCalled();
  });

  it("is idempotent: pinning a pinned record writes nothing", async () => {
    livePins(3);
    const result = await pinRecord("dnd5e", "spells", 102);
    expect(result).toEqual({ ok: true });
    expect(db.pin.create).not.toHaveBeenCalled();
  });

  it("treats a concurrent duplicate pin as success", async () => {
    db.pin.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("dup", {
        code: "P2002",
        clientVersion: "test",
      })
    );
    await expect(pinRecord("dnd5e", "spells", 7)).resolves.toEqual({
      ok: true,
    });
  });

  it("allows the 30th pin and refuses the 31st", async () => {
    livePins(29);
    expect(await pinRecord("dnd5e", "spells", 7)).toEqual({ ok: true });

    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue(dmSession);
    livePins(30);
    const result = await pinRecord("dnd5e", "spells", 7);
    expect(result).toEqual({
      ok: false,
      errors: { recordId: [{ key: "pinCapReached", values: { cap: 30 } }] },
    });
    expect(db.pin.create).not.toHaveBeenCalled();
  });

  it("does not count a pin whose record is gone against the cap", async () => {
    livePins(30);
    // The last pin's record was deleted by a path that missed its pin.
    db.spells.findMany.mockImplementation(
      (args: { where: { id: { in: number[] } } }) =>
        args.where.id.in
          .filter((id) => id !== 130)
          .map((id) => ({ id, name: `Spell ${id}` }))
    );

    expect(await pinRecord("dnd5e", "spells", 7)).toEqual({ ok: true });
  });
});
