import { beforeEach, describe, expect, it, vi } from "vitest";
import { strToU8, zipSync } from "fflate";
import sharp from "sharp";

import buildSettingArchive from "@/app/lib/export/buildSettingArchive";
import PageType from "@/app/lib/definitions/types/PageType";

// Every table answers reads only: a write would be a call nobody mocked.
const { factionFind, zoneFind, worldFind } = vi.hoisted(() => ({
  worldFind: vi.fn(),
  factionFind: vi.fn(),
  zoneFind: vi.fn(),
}));
vi.mock("@/app/lib/connections/prisma", () => {
  const readOnly = (findMany = vi.fn().mockResolvedValue([])) => ({ findMany });
  return {
    default: new Proxy(
      {
        faction: readOnly(factionFind),
        zone: { findMany: zoneFind, findFirst: worldFind },
      },
      { get: (target, key: string) => target[key as "zone"] ?? readOnly() }
    ),
  };
});
const { put } = vi.hoisted(() => ({ put: vi.fn() }));
vi.mock("@/app/lib/storage/defaultRecordImageStore", () => ({
  default: { put },
}));
vi.mock("@/app/lib/storage/defaultMapImageStore", () => ({ default: { put } }));

import previewSettingImport from "./previewSettingImport";

const empty = <T>(value: () => T) =>
  Object.fromEntries(
    Object.values(PageType).map((p) => [p, value()])
  ) as Record<PageType, T>;

const archive = (withImages = false) =>
  buildSettingArchive({
    data: {
      domains: {
        ...empty(() => []),
        [PageType.Faction]: [
          {
            id: 1,
            name: "Gilda",
            description: "",
            imageId: withImages ? 7 : null,
          },
          {
            id: 2,
            name: "Mano",
            description: "",
            imageId: withImages ? 8 : null,
          },
        ],
      },
      places: [
        {
          id: 1,
          title: "Kang",
          description: null,
          kind: "region",
          parentId: null,
          mapImage: null,
        },
      ],
      landmarks: [],
      images: withImages
        ? [7, 8].map((id) => ({
            id,
            displayKey: id === 7 ? "good.webp" : "bad.webp",
            mimeType: "image/webp",
            width: 8,
            height: 8,
          }))
        : [],
      bundles: empty(() => ({})),
    },
    t: (key) => key,
    exportedAt: new Date("2026-12-16T18:00:00Z"),
    readRecordImage: async (key) =>
      key === "good.webp"
        ? new Uint8Array(
            await sharp({
              create: { width: 8, height: 8, channels: 3, background: "#468" },
            })
              .png()
              .toBuffer()
          )
        : new TextEncoder().encode("not an image"),
    readMapImage: () => Promise.resolve(null),
  });

describe("previewSettingImport (SPEC-033 T4)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    factionFind.mockResolvedValue([{ name: "Gilda" }]);
    zoneFind.mockResolvedValue([]);
    worldFind.mockResolvedValue({ id: 12 });
  });

  it("summarises what the import would create, and the names already there", async () => {
    const result = await previewSettingImport(await archive());

    expect(result).toEqual({
      ok: true,
      summary: expect.objectContaining({
        collisions: { [PageType.Faction]: ["Gilda"] },
        missingImages: [],
      }) as unknown,
    });
    if (!result.ok) return;
    expect(result.summary.counts).toMatchObject({
      factions: 2,
      places: 1,
      npc: 0,
    });
    expect(factionFind).toHaveBeenCalledWith({
      where: { name: { in: ["Gilda", "Mano"] } },
      select: { name: true },
    });
  });

  it("names the image the import would refuse, before anything is written", async () => {
    const result = await previewSettingImport(await archive(true));

    expect(result.ok && result.summary.missingImages).toEqual([
      "images/records/bad.webp",
    ]);
    expect(put).not.toHaveBeenCalled();
  });

  it("refuses a world with no map on an empty install (TD-176)", async () => {
    worldFind.mockResolvedValue(null);
    expect(await previewSettingImport(await archive())).toMatchObject({
      ok: false,
      problems: [{ code: "rootMapMissing" }],
    });
  });

  it("writes nothing: no image is stored", async () => {
    await previewSettingImport(await archive());
    expect(put).not.toHaveBeenCalled();
  });

  it("answers the archive's problems instead of a summary", async () => {
    const result = await previewSettingImport(
      zipSync({ "x.txt": strToU8("x") })
    );
    expect(result).toEqual({
      ok: false,
      problems: [{ entry: "manifest.json", code: "missingManifest" }],
    });
    expect(factionFind).not.toHaveBeenCalled();
  });
});
