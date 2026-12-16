import { describe, expect, it } from "vitest";

import buildManifest, {
  EXPORT_FORMAT_VERSION,
  exportManifestSchema,
  readManifest,
} from "./exportManifest";
import PageType from "@/app/lib/definitions/types/PageType";

const exportedAt = new Date("2026-12-16T17:30:00.000Z");

describe("buildManifest (SPEC-033 T2)", () => {
  it("carries the format version and the export date", () => {
    const manifest = buildManifest({ exportedAt, counts: {} });
    expect(manifest.formatVersion).toBe(EXPORT_FORMAT_VERSION);
    expect(manifest.exportedAt).toBe("2026-12-16T17:30:00.000Z");
  });

  it("lists every domain, an empty one as 0", () => {
    const manifest = buildManifest({
      exportedAt,
      counts: { [PageType.Npc]: 3 },
    });
    expect(Object.keys(manifest.counts).sort()).toEqual(
      [...Object.values(PageType), "places", "landmarks"].sort()
    );
    expect(manifest.counts.places).toBe(0);
    expect(manifest.counts[PageType.Npc]).toBe(3);
    expect(manifest.counts[PageType.Spell]).toBe(0);
  });

  it("names the systems whose catalogues have records, in the app's order", () => {
    expect(
      buildManifest({
        exportedAt,
        counts: { [PageType.DhClass]: 1, [PageType.Spell]: 2 },
      }).systems
    ).toEqual(["dnd5e", "daggerheart"]);
    expect(
      buildManifest({ exportedAt, counts: { [PageType.DhLoot]: 1 } }).systems
    ).toEqual(["daggerheart"]);
  });

  it("names no system for records every system shares", () => {
    expect(
      buildManifest({
        exportedAt,
        counts: { [PageType.Npc]: 4, [PageType.Faction]: 1 },
      }).systems
    ).toEqual([]);
  });

  it("matches its own schema, through JSON", () => {
    const manifest = buildManifest({
      exportedAt,
      counts: { [PageType.Deity]: 2 },
    });
    const parsed = exportManifestSchema.parse(
      JSON.parse(JSON.stringify(manifest))
    );
    expect(parsed).toEqual(manifest);
  });
});

describe("buildManifest: notice and missing images (SPEC-033 T3)", () => {
  it("is empty when nothing calls for a notice", () => {
    const manifest = buildManifest({ exportedAt, counts: {} });
    expect(manifest.notice).toEqual([]);
    expect(manifest.missingImages).toEqual([]);
  });

  it("lists the notice's reasons once each, in a fixed order", () => {
    expect(
      buildManifest({
        exportedAt,
        counts: {},
        notice: ["srdReference", "dnd5eCatalogue", "srdReference"],
      }).notice
    ).toEqual(["dnd5eCatalogue", "srdReference"]);
  });

  it("names the images it could not find", () => {
    expect(
      buildManifest({
        exportedAt,
        counts: {},
        missingImages: ["images/maps/gone.webp"],
      }).missingImages
    ).toEqual(["images/maps/gone.webp"]);
  });
});

describe("readManifest", () => {
  const valid = () =>
    JSON.parse(
      JSON.stringify(
        buildManifest({ exportedAt, counts: { [PageType.Npc]: 1 } })
      )
    ) as Record<string, unknown>;

  it("accepts a manifest this app wrote", () => {
    const result = readManifest(valid());
    expect(result.ok).toBe(true);
  });

  it("refuses a newer format with the version it needs, whatever its shape", () => {
    expect(
      readManifest({ formatVersion: EXPORT_FORMAT_VERSION + 1, other: "shape" })
    ).toEqual({
      ok: false,
      reason: "newerVersion",
      formatVersion: EXPORT_FORMAT_VERSION + 1,
    });
  });

  it.each([
    ["no manifest content", null],
    ["a string", "manifest"],
    ["no version", { ...valid(), formatVersion: undefined }],
    ["a version of 0", { ...valid(), formatVersion: 0 }],
    ["a date that is not ISO", { ...valid(), exportedAt: "yesterday" }],
    ["an unknown system", { ...valid(), systems: ["pf2e"] }],
    ["an unknown domain", { ...valid(), counts: { campaigns: 1 } }],
    ["an unknown notice reason", { ...valid(), notice: ["ogl"] }],
    ["no missing-images list", { ...valid(), missingImages: undefined }],
    [
      "a negative count",
      { ...valid(), counts: { ...(valid().counts as object), npc: -1 } },
    ],
  ])("refuses %s as invalid", (_name, input) => {
    const result = readManifest(input);
    expect(result).toMatchObject({ ok: false, reason: "invalid" });
    if (!result.ok && result.reason === "invalid") {
      expect(result.issues.length).toBeGreaterThan(0);
    }
  });
});
