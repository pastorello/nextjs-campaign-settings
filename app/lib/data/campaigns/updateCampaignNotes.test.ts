import { beforeEach, describe, expect, it, vi } from "vitest";

import { auth } from "@/auth";
import { ForbiddenError, UnauthorizedError } from "@/app/lib/auth/requireDm";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { campaign } = vi.hoisted(() => ({
  campaign: { updateMany: vi.fn() },
}));
vi.mock("@/app/lib/connections/prisma", () => ({ default: { campaign } }));

import updateCampaignNotes from "./updateCampaignNotes";

describe("updateCampaignNotes (SPEC-039 T2)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({
      user: { id: "dm", role: "dm" },
    } as never);
    campaign.updateMany.mockResolvedValue({ count: 1 });
  });

  it("refuses a player and a missing session, without writing", async () => {
    vi.mocked(auth).mockResolvedValue({
      user: { id: "p", role: "player" },
    } as never);
    await expect(
      updateCampaignNotes({ campaignId: 3, notes: "<p>x</p>" })
    ).rejects.toBeInstanceOf(ForbiddenError);

    vi.mocked(auth).mockResolvedValue(null as never);
    await expect(
      updateCampaignNotes({ campaignId: 3, notes: "<p>x</p>" })
    ).rejects.toBeInstanceOf(UnauthorizedError);

    expect(campaign.updateMany).not.toHaveBeenCalled();
  });

  it("writes the sanitised notes", async () => {
    const result = await updateCampaignNotes({
      campaignId: 3,
      notes:
        '<p onclick="x()">Fili <strong>aperti</strong><script>1</script></p>',
    });

    expect(result).toEqual({ ok: true });
    expect(campaign.updateMany).toHaveBeenCalledWith({
      where: { id: 3 },
      data: { notes: "<p>Fili <strong>aperti</strong></p>" },
    });
  });

  it.each([null, "", "   "])("clears the notes on %j", async (notes) => {
    const result = await updateCampaignNotes({ campaignId: 3, notes });

    expect(result).toEqual({ ok: true });
    expect(campaign.updateMany).toHaveBeenCalledWith({
      where: { id: 3 },
      data: { notes: null },
    });
  });

  it("rejects a bad id with a field error, without writing", async () => {
    const result = await updateCampaignNotes({ campaignId: -1, notes: null });

    expect(result.ok).toBe(false);
    expect(campaign.updateMany).not.toHaveBeenCalled();
  });

  it("rejects notes that are not text, without writing", async () => {
    const result = await updateCampaignNotes({
      campaignId: 3,
      notes: 42 as never,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors).toHaveProperty("notes");
    expect(campaign.updateMany).not.toHaveBeenCalled();
  });

  it("answers a missing campaign with a field error", async () => {
    campaign.updateMany.mockResolvedValue({ count: 0 });

    const result = await updateCampaignNotes({ campaignId: 99, notes: null });

    expect(result).toEqual({
      ok: false,
      errors: { campaignId: [expect.anything()] },
    });
  });
});
