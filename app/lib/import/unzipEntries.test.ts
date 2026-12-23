import { afterEach, describe, expect, it, vi } from "vitest";
import { strToU8, UnzipInflate, Zip, ZipDeflate, zipSync } from "fflate";

import unzipEntries, { isSafeEntryName } from "./unzipEntries";
import archiveLimits, { type ArchiveLimits } from "./archiveLimits";

const limits = (over: Partial<ArchiveLimits> = {}): ArchiveLimits => ({
  ...archiveLimits,
  ...over,
});
const wantAll = () => 1024;
const fatal = () => true;

describe("isSafeEntryName (SPEC-033 T4, zip-slip)", () => {
  it.each([
    "manifest.json",
    "data/npc.json",
    "images/maps/a.webp",
    "markdown/npc/",
  ])("accepts %s", (name) => expect(isSafeEntryName(name)).toBe(true));

  it.each([
    "../x",
    "data/../../etc/passwd",
    "/etc/passwd",
    "C:/Windows/x",
    "data\\npc.json",
    "data/./npc.json",
    "data//npc.json",
    "a\0b",
    "",
  ])("refuses %j", (name) => expect(isSafeEntryName(name)).toBe(false));
});

describe("unzipEntries (SPEC-033 T4)", () => {
  it("reads the wanted entries and skips the rest unread", () => {
    const zip = zipSync({
      "manifest.json": strToU8("{}"),
      "markdown/index.md": strToU8("# x"),
    });
    const capFor = (name: string) => (name === "manifest.json" ? 100 : null);
    const result = unzipEntries(zip, limits(), capFor, fatal);
    expect(result.problems).toEqual([]);
    expect([...result.entries.keys()]).toEqual(["manifest.json"]);
  });

  it("refuses the whole archive for one unsafe name", () => {
    const zip = zipSync({
      "manifest.json": strToU8("{}"),
      "../evil": strToU8("x"),
    });
    const result = unzipEntries(zip, limits(), wantAll, fatal);
    expect(result.problems).toEqual([{ entry: "../evil", code: "unsafePath" }]);
  });

  it("refuses an upload over the archive cap before reading it", () => {
    const zip = zipSync({ "a.json": strToU8("x".repeat(100)) });
    const result = unzipEntries(
      zip,
      limits({ maxArchiveBytes: 10 }),
      wantAll,
      fatal
    );
    expect(result.problems[0]).toMatchObject({ code: "archiveTooLarge" });
    expect(result.entries.size).toBe(0);
  });

  it("refuses too many entries", () => {
    const files = Object.fromEntries(
      Array.from({ length: 6 }, (_, i) => [`f${i}.md`, strToU8("x")])
    );
    const result = unzipEntries(
      zipSync(files),
      limits({ maxEntries: 5 }),
      () => null,
      fatal
    );
    expect(result.problems).toEqual([
      { entry: "(archive)", code: "tooManyEntries", detail: "5" },
    ]);
  });

  it("refuses a bomb: an entry that inflates past its cap", () => {
    const zip = zipSync(
      { "data/npc.json": new Uint8Array(5_000_000) },
      { level: 9 }
    );
    expect(zip.byteLength).toBeLessThan(20_000);
    const result = unzipEntries(zip, limits(), () => 1_000_000, fatal);
    expect(result.problems).toEqual([
      { entry: "data/npc.json", code: "entryTooLarge", detail: "1000000" },
    ]);
  });

  it("counts the bytes actually inflated, not the size the entry declares", () => {
    const zip = zipSync(
      { "data/npc.json": new Uint8Array(50_000) },
      { level: 9 }
    );
    declareTenBytes(zip);
    const result = unzipEntries(zip, limits(), () => 1_000, fatal);
    expect(result.entries.has("data/npc.json")).toBe(false);
    expect(result.problems.length).toBeGreaterThan(0);
  });

  // TD-174: the caps only help if they are checked before the whole entry is
  // inflated. 64 MB of zeros compress to about 64 KB, four slices.
  describe.each([
    ["a size that is a lie", () => declareTenBytes(zeros(64))],
    ["no size at all", () => zerosWithoutSize(64)],
  ])("a bomb that declares %s", (_, bomb) => {
    afterEach(() => vi.restoreAllMocks());

    it("is refused, once, after inflating a slice of it", () => {
      const inflated = vi.spyOn(UnzipInflate.prototype, "push");
      const zip = bomb();
      const result = unzipEntries(zip, limits(), () => 1_000_000, fatal);
      expect(result.problems).toEqual([
        { entry: "data/npc.json", code: "entryTooLarge", detail: "1000000" },
      ]);
      expect(result.entries.size).toBe(0);
      expect(bytesPushed(inflated.mock.calls)).toBeLessThanOrEqual(16 * 1024);
    });

    it("is left out, and the rest of it not inflated, when not fatal", () => {
      const inflated = vi.spyOn(UnzipInflate.prototype, "push");
      const zip = bomb();
      const result = unzipEntries(
        zip,
        limits(),
        () => 1_000_000,
        () => false
      );
      expect(result.problems).toEqual([]);
      expect(result.oversized).toEqual(new Set(["data/npc.json"]));
      expect(bytesPushed(inflated.mock.calls)).toBeLessThanOrEqual(16 * 1024);
    });
  });

  it("names an oversized stored entry once, however many slices it spans", () => {
    const zip = declareTenBytes(
      zipSync({ "data/npc.json": new Uint8Array(100_000) }, { level: 0 })
    );
    const result = unzipEntries(zip, limits(), () => 1_000, fatal);
    expect(result.problems).toEqual([
      { entry: "data/npc.json", code: "entryTooLarge", detail: "1000" },
    ]);
  });

  // Headers, names and data descriptors fall across the slices' edges.
  it.each([
    ["with sizes", (files: Files) => zipSync(files)],
    ["with data descriptors", zipWithoutSizes],
  ])("reads every entry back whole, %s", (_, build) => {
    const files = Object.fromEntries(
      Array.from({ length: 300 }, (_, i) => [`data/${i}.json`, noise(i * 7, i)])
    );
    files["data/large.json"] = noise(100_000, 1);
    const result = unzipEntries(build(files), limits(), () => 200_000, fatal);
    expect(result.problems).toEqual([]);
    expect(result.entries.size).toBe(301);
    for (const [name, bytes] of Object.entries(files)) {
      expect(Buffer.compare(result.entries.get(name)!, bytes)).toBe(0);
    }
  });

  it("caps the total inflated across entries", () => {
    const zip = zipSync({
      "a.json": new Uint8Array(600),
      "b.json": new Uint8Array(600),
    });
    const result = unzipEntries(
      zip,
      limits({ maxTotalBytes: 1_000 }),
      wantAll,
      fatal
    );
    expect(result.problems).toContainEqual({
      entry: "(archive)",
      code: "archiveTooLarge",
      detail: "1000",
    });
  });

  it("leaves out an oversized entry that is not fatal, without refusing", () => {
    const zip = zipSync({ "images/maps/a.png": new Uint8Array(2_000) });
    const result = unzipEntries(
      zip,
      limits(),
      () => 1_000,
      () => false
    );
    expect(result.problems).toEqual([]);
    expect(result.oversized).toEqual(new Set(["images/maps/a.png"]));
    expect(result.entries.size).toBe(0);
  });

  it("refuses bytes that are not a zip", () => {
    const result = unzipEntries(
      strToU8("just some text"),
      limits(),
      wantAll,
      fatal
    );
    expect(result.problems[0]).toMatchObject({ code: "notAZip" });
  });

  it("refuses the same entry name twice", () => {
    const zip = zipSync({ "a.json": strToU8("1") });
    const doubled = concatZips(zip);
    const result = unzipEntries(doubled, limits(), wantAll, fatal);
    expect(result.problems).toContainEqual({
      entry: "a.json",
      code: "duplicateEntry",
    });
  });
});

/** The local entries of a one-file zip, twice, then its directory. */
function concatZips(zip: Uint8Array): Uint8Array {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  let central = 0;
  for (let i = 0; i < zip.byteLength - 4; i++) {
    if (view.getUint32(i, true) === 0x02014b50) {
      central = i;
      break;
    }
  }
  const local = zip.subarray(0, central);
  const out = new Uint8Array(local.byteLength * 2 + zip.byteLength - central);
  out.set(local, 0);
  out.set(local, local.byteLength);
  out.set(zip.subarray(central), local.byteLength * 2);
  return out;
}

type Files = Record<string, Uint8Array>;

const zeros = (megabytes: number) =>
  zipSync(
    { "data/npc.json": new Uint8Array(megabytes * 1024 * 1024) },
    { level: 9 }
  );

/** Zips as a streaming writer does: sizes only after each entry's data. */
function zipStream(write: (zip: Zip) => void): Uint8Array {
  const chunks: Uint8Array[] = [];
  const zip = new Zip((error, chunk) => {
    if (error) throw error;
    chunks.push(chunk);
  });
  write(zip);
  zip.end();
  return new Uint8Array(Buffer.concat(chunks));
}

const zerosWithoutSize = (megabytes: number) =>
  zipStream((zip) => {
    const entry = new ZipDeflate("data/npc.json", { level: 9 });
    zip.add(entry);
    const megabyte = new Uint8Array(1024 * 1024);
    for (let i = 1; i <= megabytes; i++) entry.push(megabyte, i === megabytes);
  });

const zipWithoutSizes = (files: Files) =>
  zipStream((zip) => {
    for (const [name, bytes] of Object.entries(files)) {
      const entry = new ZipDeflate(name);
      zip.add(entry);
      entry.push(bytes, true);
    }
  });

/**
 * Rewrites a one-file zip's declared uncompressed size, in the local header
 * and the central directory, to a lie: 10 bytes.
 */
function declareTenBytes(zip: Uint8Array): Uint8Array {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  view.setUint32(22, 10, true);
  for (let i = zip.byteLength - 22; i >= 0; i--) {
    if (view.getUint32(i, true) === 0x02014b50) {
      view.setUint32(i + 24, 10, true);
      break;
    }
  }
  return zip;
}

/** Bytes that do not compress, the same for the same seed. */
function noise(length: number, seed: number): Uint8Array {
  let state = seed + 1;
  return Uint8Array.from({ length }, () => {
    state = (state * 48_271) % 2_147_483_647;
    return state & 0xff;
  });
}

const bytesPushed = (calls: [Uint8Array, boolean][]) =>
  calls.reduce((sum, [chunk]) => sum + chunk.byteLength, 0);
