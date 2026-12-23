import { beforeEach, describe, expect, it, vi } from "vitest";
import { strToU8, zipSync } from "fflate";

import DatabaseError from "@/app/lib/errors/DatabaseError";
import buildSettingArchive from "@/app/lib/export/buildSettingArchive";
import PageType from "@/app/lib/definitions/types/PageType";

const {
  transaction,
  findFirst,
  writeSetting,
  storeImages,
  discardImages,
  checkRootMap,
} = vi.hoisted(() => ({
  transaction: vi.fn(),
  findFirst: vi.fn(),
  writeSetting: vi.fn(),
  storeImages: vi.fn(),
  discardImages: vi.fn(),
  checkRootMap: vi.fn(),
}));
vi.mock("@/app/lib/connections/prisma", () => ({
  default: { $transaction: transaction },
}));
vi.mock("./writeSetting", () => ({ default: writeSetting }));
vi.mock("./checkRootMap", () => ({ default: checkRootMap }));
vi.mock("./storeArchiveImages", () => ({
  default: storeImages,
  discardArchiveImages: discardImages,
}));

import importSetting from "./importSetting";

const empty = <T>(value: () => T) =>
  Object.fromEntries(
    Object.values(PageType).map((p) => [p, value()])
  ) as Record<PageType, T>;

const archive = () =>
  buildSettingArchive({
    data: {
      domains: {
        ...empty(() => []),
        [PageType.Faction]: [
          { id: 1, name: "Gilda", description: "", imageId: null },
        ],
      },
      places: [],
      landmarks: [],
      images: [],
      bundles: empty(() => ({})),
    },
    t: (key) => key,
    exportedAt: new Date("2026-12-16T18:00:00Z"),
    readRecordImage: () => Promise.resolve(null),
    readMapImage: () => Promise.resolve(null),
  });

const stored = {
  records: new Map(),
  maps: new Map([["kang.png", "new.png"]]),
  rejected: ["images/records/bad.webp"],
};

describe("importSetting (SPEC-033 T5, T6)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const tx = { zone: { findFirst } };
    transaction.mockImplementation((run: (tx: unknown) => Promise<unknown>) =>
      run(tx)
    );
    findFirst.mockResolvedValue(null);
    writeSetting.mockResolvedValue(new Map());
    storeImages.mockResolvedValue(stored);
    checkRootMap.mockResolvedValue([]);
    discardImages.mockResolvedValue(undefined);
  });

  it("writes the whole archive in one bounded transaction", async () => {
    const result = await importSetting(await archive());

    expect(result).toMatchObject({ ok: true });
    if (result.ok) expect(result.summary.counts).toMatchObject({ factions: 1 });
    expect(transaction).toHaveBeenCalledTimes(1);
    expect(transaction).toHaveBeenCalledWith(expect.any(Function), {
      timeout: 120_000,
      maxWait: 10_000,
    });
    expect(writeSetting).toHaveBeenCalledWith(
      { zone: { findFirst } },
      expect.objectContaining({ manifest: expect.anything() as unknown }),
      { existingRootId: null, images: stored }
    );
    expect(discardImages).not.toHaveBeenCalled();
  });

  it("puts the archive under the install's existing world", async () => {
    findFirst.mockResolvedValue({ id: 12 });
    await importSetting(await archive());
    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { kind: "region", parentId: null } })
    );
    expect(writeSetting).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      { existingRootId: 12, images: stored }
    );
  });

  it("answers a failed write as a database error", async () => {
    writeSetting.mockRejectedValue(new Error("unique constraint"));
    await expect(importSetting(await archive())).rejects.toBeInstanceOf(
      DatabaseError
    );
    // The files stored before the transaction are deleted again (T6).
    expect(discardImages).toHaveBeenCalledWith(stored, expect.anything());
  });

  it("stores the images before the transaction, and lists the ones refused (T6)", async () => {
    const order: string[] = [];
    storeImages.mockImplementation(() => {
      order.push("images");
      return Promise.resolve(stored);
    });
    transaction.mockImplementation((run: (tx: unknown) => Promise<unknown>) => {
      order.push("transaction");
      return run({ zone: { findFirst } });
    });
    const result = await importSetting(await archive());
    expect(order).toEqual(["images", "transaction"]);
    expect(result.ok && result.summary.missingImages).toEqual([
      "images/records/bad.webp",
    ]);
  });

  it("refuses a world the app could not open, before storing anything (TD-176)", async () => {
    const problems = [{ entry: "data/places.json", code: "rootMapMissing" }];
    checkRootMap.mockResolvedValue(problems);
    expect(await importSetting(await archive())).toEqual({
      ok: false,
      problems,
    });
    expect(storeImages).not.toHaveBeenCalled();
    expect(transaction).not.toHaveBeenCalled();
  });

  it("answers the archive's problems and opens no transaction", async () => {
    expect(await importSetting(zipSync({ "x.txt": strToU8("x") }))).toEqual({
      ok: false,
      problems: [{ entry: "manifest.json", code: "missingManifest" }],
    });
    expect(transaction).not.toHaveBeenCalled();
    expect(storeImages).not.toHaveBeenCalled();
  });
});
