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

import unpinRecord from "./unpinRecord";

describe("unpinRecord (SPEC-040 T1)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue(dmSession);
    db.$transaction.mockImplementation(
      (run: (tx: typeof db) => Promise<unknown>) => run(db)
    );
    db.pin.findUnique.mockResolvedValue({ id: "pin-2", position: 2 });
  });

  it("refuses an unauthenticated request without writing", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    await expect(unpinRecord("dnd5e", "spells", 7)).rejects.toBeInstanceOf(
      UnauthorizedError
    );
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it("refuses a player without writing", async () => {
    vi.mocked(auth).mockResolvedValue(playerSession);
    await expect(unpinRecord("dnd5e", "spells", 7)).rejects.toBeInstanceOf(
      ForbiddenError
    );
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it("refuses a domain outside the pinnable list with a field error", async () => {
    const result = await unpinRecord("dnd5e", "campaign", 7);
    expect(!result.ok && result.errors.domain).toBeDefined();
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it("deletes only the DM's own pin and closes the gap behind it", async () => {
    const result = await unpinRecord("dnd5e", "spells", 7);

    expect(result).toEqual({ ok: true });
    expect(db.pin.findUnique).toHaveBeenCalledWith({
      where: {
        userId_system_domain_recordId: {
          userId: DM_ID,
          system: "dnd5e",
          domain: "spells",
          recordId: 7,
        },
      },
      select: { id: true, position: true },
    });
    expect(db.pin.delete).toHaveBeenCalledWith({ where: { id: "pin-2" } });
    expect(db.pin.updateMany).toHaveBeenCalledWith({
      where: { userId: DM_ID, system: "dnd5e", position: { gt: 2 } },
      data: { position: { decrement: 1 } },
    });
  });

  it("is idempotent: unpinning a record not pinned writes nothing", async () => {
    db.pin.findUnique.mockResolvedValue(null);
    expect(await unpinRecord("dnd5e", "spells", 7)).toEqual({ ok: true });
    expect(db.pin.delete).not.toHaveBeenCalled();
    expect(db.pin.updateMany).not.toHaveBeenCalled();
  });
});
