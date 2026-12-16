import { beforeEach, describe, expect, it, vi } from "vitest";
import { strToU8, zipSync } from "fflate";

import { auth } from "@/auth";
import { UnauthorizedError } from "@/app/lib/auth/requireDm";
import DatabaseError from "@/app/lib/errors/DatabaseError";
import buildSettingArchive from "@/app/lib/export/buildSettingArchive";
import PageType from "@/app/lib/definitions/types/PageType";

vi.mock("@/auth", () => ({ auth: vi.fn() }));

const {
  transaction,
  findFirst,
  writeSetting,
  revalidateDashboard,
  storeImages,
  discardImages,
} = vi.hoisted(() => ({
  transaction: vi.fn(),
  findFirst: vi.fn(),
  writeSetting: vi.fn(),
  revalidateDashboard: vi.fn(),
  storeImages: vi.fn(),
  discardImages: vi.fn(),
}));
vi.mock("@/app/lib/connections/prisma", () => ({
  default: { $transaction: transaction },
}));
vi.mock("./writeSetting", () => ({ default: writeSetting }));
vi.mock("./storeArchiveImages", () => ({
  default: storeImages,
  discardArchiveImages: discardImages,
}));
vi.mock("@/app/lib/utils/revalidateDashboard", () => ({
  revalidateDashboard,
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

const form = (bytes: Uint8Array | null) => {
  const data = new FormData();
  if (bytes) data.set("archive", new Blob([bytes as BlobPart]), "setting.zip");
  return data;
};

describe("importSetting (SPEC-033 T5, T6)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({
      user: { name: "dm", role: "dm" },
    } as never);
    const tx = { zone: { findFirst } };
    transaction.mockImplementation((run: (tx: unknown) => Promise<unknown>) =>
      run(tx)
    );
    findFirst.mockResolvedValue(null);
    writeSetting.mockResolvedValue(new Map());
    storeImages.mockResolvedValue(stored);
    discardImages.mockResolvedValue(undefined);
  });

  it("refuses an unauthenticated request and a player, writing nothing", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    await expect(importSetting(form(await archive()))).rejects.toBeInstanceOf(
      UnauthorizedError
    );
    vi.mocked(auth).mockResolvedValue({
      user: { name: "p", role: "player" },
    } as never);
    await expect(importSetting(form(await archive()))).rejects.toThrow();
    expect(transaction).not.toHaveBeenCalled();
  });

  it("writes the whole archive in one bounded transaction, then re-renders", async () => {
    const result = await importSetting(form(await archive()));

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
    expect(revalidateDashboard).toHaveBeenCalledWith("factions");
    expect(discardImages).not.toHaveBeenCalled();
  });

  it("puts the archive under the install's existing world", async () => {
    findFirst.mockResolvedValue({ id: 12 });
    await importSetting(form(await archive()));
    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { kind: "region", parentId: null } })
    );
    expect(writeSetting).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      { existingRootId: 12, images: stored }
    );
  });

  it("answers a failed write as a database error and re-renders nothing", async () => {
    writeSetting.mockRejectedValue(new Error("unique constraint"));
    await expect(importSetting(form(await archive()))).rejects.toBeInstanceOf(
      DatabaseError
    );
    expect(revalidateDashboard).not.toHaveBeenCalled();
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
    const result = await importSetting(form(await archive()));
    expect(order).toEqual(["images", "transaction"]);
    expect(result.ok && result.summary.missingImages).toEqual([
      "images/records/bad.webp",
    ]);
  });

  it("answers the archive's problems and opens no transaction", async () => {
    expect(
      await importSetting(form(zipSync({ "x.txt": strToU8("x") })))
    ).toEqual({
      ok: false,
      problems: [{ entry: "manifest.json", code: "missingManifest" }],
    });
    expect(await importSetting(form(null))).toEqual({
      ok: false,
      problems: [{ entry: "(archive)", code: "notAZip" }],
    });
    expect(transaction).not.toHaveBeenCalled();
    expect(storeImages).not.toHaveBeenCalled();
  });
});
