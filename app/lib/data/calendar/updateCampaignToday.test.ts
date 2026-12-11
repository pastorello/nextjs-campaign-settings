import { beforeEach, describe, expect, it, vi } from "vitest";

import { auth } from "@/auth";
import { ForbiddenError, UnauthorizedError } from "@/app/lib/auth/requireDm";
import NotFoundError from "@/app/lib/errors/NotFoundError";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
const { revalidatePath } = vi.hoisted(() => ({ revalidatePath: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath }));

const { update, findUnique } = vi.hoisted(() => ({
  update: vi.fn(),
  findUnique: vi.fn(),
}));
vi.mock("@/app/lib/connections/prisma", () => ({
  default: { campaign: { update, findUnique } },
}));

import updateCampaignToday from "./updateCampaignToday";

describe("updateCampaignToday (SPEC-036)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({
      user: { name: "dm", role: "dm" },
    } as never);
    findUnique.mockResolvedValue({ id: 1 });
    update.mockResolvedValue({});
  });

  it("rejects an unauthenticated request without writing", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);

    await expect(
      updateCampaignToday(1, { currentHour: 10 })
    ).rejects.toBeInstanceOf(UnauthorizedError);
    expect(update).not.toHaveBeenCalled();
  });

  it("rejects a player", async () => {
    vi.mocked(auth).mockResolvedValue({
      user: { name: "p", role: "player" },
    } as never);

    await expect(
      updateCampaignToday(1, { currentHour: 10 })
    ).rejects.toBeInstanceOf(ForbiddenError);
    expect(update).not.toHaveBeenCalled();
  });

  it("writes only the fields given", async () => {
    const result = await updateCampaignToday(1, {
      currentDay: 2_100_001,
      currentHour: 0,
    });

    expect(result).toEqual({ ok: true });
    expect(update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { currentDay: 2_100_001, currentHour: 0 },
    });
    expect(revalidatePath).toHaveBeenCalledWith(
      "/[locale]/dashboard/[system]/campaign/[campaignId]",
      "page"
    );
  });

  it("saves the temperature, the environment and a re-roll", async () => {
    await updateCampaignToday(1, {
      temperature: "severeHeat",
      environment: "desert",
      weatherSeed: 3,
    });

    expect(update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: {
        temperature: "severeHeat",
        environment: "desert",
        weatherSeed: 3,
      },
    });
  });

  it.each([
    ["an hour past 23", { currentHour: 24 }, "currentHour"],
    ["an unknown temperature", { temperature: "lukewarm" }, "temperature"],
    ["an unknown environment", { environment: "moon" }, "environment"],
    ["a negative re-roll", { weatherSeed: -1 }, "weatherSeed"],
    ["a day before the dawn of time", { currentDay: -1 }, "currentDay"],
  ])("refuses %s with a field error", async (_, patch, field) => {
    const result = await updateCampaignToday(1, patch as never);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors)).toContain(field);
    expect(update).not.toHaveBeenCalled();
  });

  it("refuses an unknown key rather than ignoring it", async () => {
    const result = await updateCampaignToday(1, { title: "x" } as never);

    expect(result.ok).toBe(false);
    expect(update).not.toHaveBeenCalled();
  });

  it("is a 404 for a campaign that does not exist", async () => {
    findUnique.mockResolvedValue(null);

    await expect(
      updateCampaignToday(99, { currentHour: 1 })
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(update).not.toHaveBeenCalled();
  });
});
