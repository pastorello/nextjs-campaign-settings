import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";

import type ImageStore from "@/app/lib/storage/ImageStore";
import type { SettingArchive } from "@/app/lib/import/readSettingArchive";
import PageType from "@/app/lib/definitions/types/PageType";
import storeArchiveImages, {
  checkArchiveImages,
  discardArchiveImages,
} from "./storeArchiveImages";

function memoryStore() {
  const files = new Map<string, string>();
  let next = 0;
  const put = vi.fn((_data: Buffer, contentType: string) => {
    const key = `k${next++}.${contentType.split("/")[1]}`;
    files.set(key, contentType);
    return Promise.resolve(key);
  });
  const remove = vi.fn((key: string) => {
    files.delete(key);
    return Promise.resolve();
  });
  const store: ImageStore = {
    put,
    get: () => Promise.resolve(null),
    delete: remove,
  };
  return { store, files, put, remove };
}

const png = () =>
  sharp({
    create: { width: 8, height: 8, channels: 3, background: "#804020" },
  })
    .png()
    .toBuffer();

async function archive(): Promise<SettingArchive> {
  const image = new Uint8Array(await png());
  return {
    manifest: {} as never,
    records: Object.fromEntries(
      Object.values(PageType).map((p) => [p, []])
    ) as never,
    places: [],
    landmarks: [],
    images: [
      { id: 1, file: "images/records/a.webp" },
      { id: 2, file: "images/records/b.webp" },
    ] as never,
    imageFiles: new Map([
      ["images/records/a.webp", image],
      ["images/records/b.webp", new TextEncoder().encode("<svg/>")],
    ]),
    mapFiles: new Map([
      // Named .jpg, but a PNG: the bytes decide.
      ["kang.jpg", image],
      ["fake.png", new TextEncoder().encode("not an image")],
    ]),
    missingImages: [],
  };
}

describe("storeArchiveImages (SPEC-033 T6)", () => {
  it("re-encodes record images and stores maps under new keys, by their bytes", async () => {
    const record = memoryStore();
    const map = memoryStore();
    const stored = await storeArchiveImages(await archive(), {
      record: record.store,
      map: map.store,
    });

    const a = stored.records.get(1)!;
    expect(a.mimeType).toBe("image/webp");
    expect(record.files.get(a.displayKey)).toBe("image/webp");
    expect(record.files.get(a.thumbKey)).toBe("image/webp");
    expect(stored.maps.get("kang.jpg")).toMatch(/\.png$/);
    expect([...map.files.values()]).toEqual(["image/png"]);
  });

  it("leaves out what is not an image, and names it", async () => {
    const stored = await storeArchiveImages(await archive(), {
      record: memoryStore().store,
      map: memoryStore().store,
    });
    expect(stored.records.has(2)).toBe(false);
    expect(stored.maps.has("fake.png")).toBe(false);
    expect(stored.rejected).toEqual([
      "images/records/b.webp",
      "images/maps/fake.png",
    ]);
  });

  it("undoes what it stored when a store fails, and throws", async () => {
    const record = memoryStore();
    const map = memoryStore();
    map.put.mockRejectedValue(new Error("disk full"));
    await expect(
      storeArchiveImages(await archive(), {
        record: record.store,
        map: map.store,
      })
    ).rejects.toThrow("disk full");
    expect(record.files.size).toBe(0);
  });

  it("deletes every stored file on discard, and never throws", async () => {
    const record = memoryStore();
    const map = memoryStore();
    const stores = { record: record.store, map: map.store };
    const stored = await storeArchiveImages(await archive(), stores);
    map.remove.mockRejectedValueOnce(new Error("gone"));
    await expect(discardArchiveImages(stored, stores)).resolves.toBeUndefined();
    expect(record.files.size).toBe(0);
  });
});

describe("checkArchiveImages (the dry run)", () => {
  it("names the image that will be refused, the good one not, storing nothing", async () => {
    const value = await archive();
    value.mapFiles = new Map(); // one valid image, one not: nothing else
    expect(await checkArchiveImages(value)).toEqual(["images/records/b.webp"]);
  });
});
