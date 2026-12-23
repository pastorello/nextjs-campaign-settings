import { beforeEach, describe, expect, it, vi } from "vitest";
import sharp from "sharp";

import type { SettingArchive } from "@/app/lib/import/readSettingArchive";

const { findFirst } = vi.hoisted(() => ({ findFirst: vi.fn() }));
vi.mock("@/app/lib/connections/prisma", () => ({
  default: { zone: { findFirst } },
}));

import checkRootMap from "./checkRootMap";

const png = async () =>
  new Uint8Array(
    await sharp({
      create: { width: 8, height: 8, channels: 3, background: "#468" },
    })
      .png()
      .toBuffer()
  );

const archive = (mapImage: string | null, bytes?: Uint8Array) =>
  ({
    places: [
      { id: 1, title: "Kang", parentId: null, mapImage },
      { id: 2, title: "Città", parentId: 1, mapImage: null },
    ],
    mapFiles: new Map(bytes && mapImage ? [[mapImage, bytes]] : []),
  }) as unknown as SettingArchive;

const refusal = [
  {
    entry: "data/places.json › id 1 › mapImage",
    code: "rootMapMissing",
    detail: "Kang",
  },
];

describe("checkRootMap (TD-176)", () => {
  beforeEach(() => {
    findFirst.mockReset().mockResolvedValue(null);
  });

  it("refuses a root whose map is not in the archive, on an empty install", async () => {
    expect(await checkRootMap(archive("kang.png"))).toEqual(refusal);
  });

  it("refuses a root whose map is not an image, and one with no map", async () => {
    const text = new TextEncoder().encode("not an image");
    expect(await checkRootMap(archive("kang.png", text))).toEqual(refusal);
    expect(await checkRootMap(archive(null))).toEqual(refusal);
  });

  it("accepts a root with its map", async () => {
    expect(await checkRootMap(archive("kang.png", await png()))).toEqual([]);
  });

  it("accepts a root with no map when the install has a world", async () => {
    findFirst.mockResolvedValue({ id: 12 });
    expect(await checkRootMap(archive("kang.png"))).toEqual([]);
  });

  it("accepts an archive with no places", async () => {
    const none = { places: [], mapFiles: new Map() } as unknown;
    expect(await checkRootMap(none as SettingArchive)).toEqual([]);
  });
});
