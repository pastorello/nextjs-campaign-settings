import { beforeEach, describe, expect, it, vi } from "vitest";

import { auth } from "@/auth";
import { UnauthorizedError } from "@/app/lib/auth/requireDm";
import Faction from "@/app/lib/definitions/interfaces/faction/Faction";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { update, findUnique } = vi.hoisted(() => ({
  update: vi.fn(),
  findUnique: vi.fn(),
}));
vi.mock("@/app/lib/connections/prisma", () => ({
  default: { faction: { update, findUnique } },
}));

import updateFaction from "./updateFaction";

const validFormData: Faction = {
  id: 42,
  name: "The Silver Hand",
  description: "A knightly order sworn to root out corruption.",
};

describe("updateFaction (TD-80)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({
      user: { name: "dm", role: "dm" },
    } as never);
  });

  it("rejects an unauthenticated request without writing", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);

    await expect(updateFaction(validFormData)).rejects.toBeInstanceOf(
      UnauthorizedError
    );
    expect(update).not.toHaveBeenCalled();
  });

  it("updates the faction on valid input", async () => {
    update.mockResolvedValue({});

    const result = await updateFaction(validFormData);

    const { id, ...rest } = validFormData;
    expect(result).toEqual({ ok: true });
    expect(update).toHaveBeenCalledWith({
      where: { id },
      data: rest,
    });
  });

  it("rejects a non-positive id without writing", async () => {
    const result = await updateFaction({ ...validFormData, id: -1 });

    expect(result.ok).toBe(false);
    expect(update).not.toHaveBeenCalled();
  });

  it("drops an alias equal to the stored name when only the aliases changed (SPEC-041)", async () => {
    update.mockResolvedValue({});
    findUnique.mockResolvedValue({ name: "The Silver Hand" });

    const result = await updateFaction({
      id: 42,
      searchAliases: "La Mano d'Argento\nthe silver hand",
    } as unknown as Faction);

    expect(result).toEqual({ ok: true });
    expect(findUnique).toHaveBeenCalledWith({
      where: { id: 42 },
      select: { name: true },
    });
    expect(update).toHaveBeenCalledWith({
      where: { id: 42 },
      data: { searchAliases: "La Mano d'Argento" },
    });
  });
});
