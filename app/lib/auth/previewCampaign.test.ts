import { beforeEach, describe, expect, it, vi } from "vitest";

const findFirst = vi.hoisted(() => vi.fn());
vi.mock("@/app/lib/connections/prisma", () => ({
  default: { campaign: { findFirst } },
}));

import previewCampaign from "./previewCampaign";

const ashes = { id: 1, title: "Ashes", system: "dnd5e" };

describe("previewCampaign (SPEC-045)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findFirst.mockResolvedValue(ashes);
  });

  it("is the active campaign the value names", async () => {
    await expect(previewCampaign("1")).resolves.toEqual(ashes);
    expect(findFirst).toHaveBeenCalledWith({
      where: { id: 1, archivedAt: null },
      select: { id: true, title: true, system: true },
    });
  });

  // The last one is past Postgres's integer, which would fail the query.
  it.each([undefined, "", "abc", "0", "-1", "1.5", "1e3", " 1", "2147483648"])(
    "ignores %j without a query",
    async (value) => {
      await expect(previewCampaign(value)).resolves.toBeNull();
      expect(findFirst).not.toHaveBeenCalled();
    }
  );

  it("is null when no active campaign has that id", async () => {
    findFirst.mockResolvedValue(null);

    await expect(previewCampaign("9")).resolves.toBeNull();
  });

  it("is null for a campaign of an unknown system", async () => {
    findFirst.mockResolvedValue({ ...ashes, system: "pf2" });

    await expect(previewCampaign("1")).resolves.toBeNull();
  });
});
