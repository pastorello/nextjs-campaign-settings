import { describe, expect, it, vi } from "vitest";
import { strFromU8, unzipSync } from "fflate";

import buildSettingArchive, {
  SettingArchiveInput,
} from "./buildSettingArchive";
import PageType from "@/app/lib/definitions/types/PageType";
import SettingData from "@/app/lib/definitions/interfaces/export/SettingData";
import { EXPORT_FORMAT_VERSION } from "@/app/lib/utils/export/exportManifest";
import { SRD_5_2_1_STATEMENT } from "@/app/lib/utils/export/settingNotice";

const t = (key: string) => key;
const exportedAt = new Date("2026-12-16T18:00:00.000Z");

const emptyDomains = () =>
  Object.fromEntries(Object.values(PageType).map((p) => [p, []])) as Record<
    PageType,
    never[]
  >;

function setting(overrides: Partial<SettingData> = {}): SettingData {
  return {
    domains: emptyDomains(),
    places: [],
    landmarks: [],
    images: [],
    bundles: Object.fromEntries(
      Object.values(PageType).map((p) => [p, {}])
    ) as SettingData["bundles"],
    ...overrides,
  };
}

async function build(
  data: SettingData,
  readers: Partial<SettingArchiveInput> = {}
) {
  const zip = await buildSettingArchive({
    data,
    t,
    exportedAt,
    readRecordImage: vi.fn().mockResolvedValue(new Uint8Array([9, 9])),
    readMapImage: vi.fn().mockResolvedValue(new Uint8Array([7])),
    ...readers,
  });
  return unzipSync(zip);
}

const readJson = (files: Record<string, Uint8Array>, name: string) =>
  JSON.parse(strFromU8(files[name]!)) as Record<string, unknown>;

const world = () =>
  setting({
    domains: {
      ...emptyDomains(),
      [PageType.Npc]: [
        {
          id: 3,
          name: "Aldo",
          description:
            '<p>Friend of <a data-record-domain="npc" data-record-id="4">Bea</a>.</p>',
          imageId: 11,
          revealedTo: [1],
          zoneId: 1,
          poiId: 2,
        },
        { id: 4, name: "Aldo", zoneId: null, poiId: null },
      ],
      [PageType.DhClass]: [
        {
          id: 8,
          name: "Bard",
          origin: "srdReference",
          features: [{ position: 1, name: "Song", text: "<p>la</p>" }],
        },
      ],
    },
    places: [
      {
        id: 1,
        title: "Kang",
        kind: "region",
        parentId: null,
        footprint: { type: "polygon", points: [[0, 0]] },
        mapImage: "kang.webp",
        imageId: null,
      },
      { id: 5, title: "Città", kind: "city", parentId: 1, mapImage: null },
    ],
    landmarks: [
      {
        id: 2,
        title: "Well",
        category: "food-drink",
        zoneId: 1,
        lat: 1,
        lng: 2,
      },
    ],
    images: [
      {
        id: 11,
        displayKey: "aldo.webp",
        mimeType: "image/webp",
        width: 10,
        height: 20,
      },
    ],
  });

describe("buildSettingArchive (SPEC-033 T3)", () => {
  it("has the layout of §5.2", async () => {
    const files = await build(world());
    const names = Object.keys(files);

    expect(names).toContain("manifest.json");
    expect(names).toContain("markdown/index.md");
    for (const pageType of Object.values(PageType)) {
      expect(names).toContain(`data/${pageType}.json`);
      // An empty domain keeps its folder (§5 edge cases).
      expect(names).toContain(`markdown/${pageType}/`);
    }
    expect(names).toContain("data/places.json");
    expect(names).toContain("data/landmarks.json");
    expect(names).toContain("data/images.json");
    expect(names).toContain("markdown/places/kang.md");
    expect(names).toContain("markdown/places/citta.md");
    for (const name of names) {
      expect(name).not.toMatch(/^\/|\.\.|\\/);
    }
  });

  it("writes every record's row, with its location and inline collections", async () => {
    const files = await build(world());
    const npcs = readJson(files, "data/npc.json");
    expect(npcs.domain).toBe("npc");
    const [aldo] = npcs.records as Record<string, unknown>[];
    expect(aldo).toMatchObject({
      id: 3,
      name: "Aldo",
      imageId: 11,
      zoneId: 1,
      poiId: 2,
    });
    expect(aldo!.description).toContain('data-record-id="4"');

    const [bard] = readJson(files, "data/classes.json").records as Record<
      string,
      unknown
    >[];
    expect(bard!.features).toEqual([
      { position: 1, name: "Song", text: "<p>la</p>" },
    ]);
  });

  it("carries places with their tree and footprint, and landmarks with their place", async () => {
    const files = await build(world());
    const places = readJson(files, "data/places.json").records as Record<
      string,
      unknown
    >[];
    expect(places[0]).toMatchObject({
      id: 1,
      parentId: null,
      footprint: { type: "polygon", points: [[0, 0]] },
      mapImage: "kang.webp",
    });
    expect(places[1]).toMatchObject({ id: 5, parentId: 1 });
    expect(readJson(files, "data/landmarks.json").records).toEqual([
      {
        id: 2,
        title: "Well",
        description: null,
        category: "food-drink",
        zoneId: 1,
        lat: 1,
        lng: 2,
      },
    ]);
    const kang = strFromU8(files["markdown/places/kang.md"]!);
    expect(kang).toContain("# Kang");
    expect(kang).toContain("### Well");
    expect(strFromU8(files["markdown/places/citta.md"]!)).toContain(
      "**common.export.parent:** Kang"
    );
  });

  it("puts no campaign, user or reveal in the archive", async () => {
    const files = await build(world());
    for (const [name, bytes] of Object.entries(files)) {
      if (!name.endsWith(".json")) continue;
      const text = strFromU8(bytes);
      expect(text).not.toMatch(/"revealedTo/);
      expect(text).not.toMatch(/campaign|"users?"|"members?"/i);
    }
    expect(
      Object.keys(files).some((name) =>
        /campaign|adventure|scene|user/i.test(name)
      )
    ).toBe(false);
  });

  it("copies each record image and each map, and says which file is which image", async () => {
    const readRecordImage = vi.fn().mockResolvedValue(new Uint8Array([1, 2]));
    const readMapImage = vi.fn().mockResolvedValue(new Uint8Array([3]));
    const files = await build(world(), { readRecordImage, readMapImage });

    expect([...files["images/records/aldo.webp"]!]).toEqual([1, 2]);
    expect([...files["images/maps/kang.webp"]!]).toEqual([3]);
    expect(readJson(files, "data/images.json").records).toEqual([
      {
        id: 11,
        file: "images/records/aldo.webp",
        mimeType: "image/webp",
        width: 10,
        height: 20,
      },
    ]);
    expect(readJson(files, "manifest.json").missingImages).toEqual([]);
  });

  it("leaves out an image whose file is gone, and names it in the manifest", async () => {
    const files = await build(world(), {
      readRecordImage: vi.fn().mockResolvedValue(null),
      readMapImage: vi.fn().mockResolvedValue(null),
    });
    expect(files["images/records/aldo.webp"]).toBeUndefined();
    expect(readJson(files, "data/images.json").records).toEqual([]);
    expect(readJson(files, "manifest.json").missingImages).toEqual([
      "images/records/aldo.webp",
      "images/maps/kang.webp",
    ]);
  });

  it("never reads an image key that is not a bare file name", async () => {
    const readMapImage = vi.fn().mockResolvedValue(new Uint8Array([3]));
    const data = world();
    data.places[0]!.mapImage = "../../etc/passwd";
    const files = await build(data, { readMapImage });
    expect(readMapImage).not.toHaveBeenCalled();
    expect(Object.keys(files).some((name) => name.includes(".."))).toBe(false);
  });

  it("gives a second record of the same name its id in the slug", async () => {
    const files = await build(world());
    expect(Object.keys(files)).toContain("markdown/npc/aldo.md");
    expect(Object.keys(files)).toContain("markdown/npc/aldo-4.md");
    const index = strFromU8(files["markdown/index.md"]!);
    expect(index).toContain("(npc/aldo-4.md)");
    expect(index).toContain("spells.page.emptyMessage");
  });

  it("writes a manifest with the counts of every domain", async () => {
    const manifest = readJson(await build(world()), "manifest.json");
    expect(manifest).toMatchObject({
      formatVersion: EXPORT_FORMAT_VERSION,
      exportedAt: "2026-12-16T18:00:00.000Z",
      systems: ["daggerheart"],
      notice: ["srdReference"],
    });
    expect(manifest.counts).toMatchObject({
      npc: 2,
      classes: 1,
      spells: 0,
      places: 2,
      landmarks: 1,
    });
  });

  it("carries NOTICE.md only when the setting calls for one", async () => {
    expect((await build(setting()))["NOTICE.md"]).toBeUndefined();

    const withSpell = await build(
      setting({
        domains: {
          ...emptyDomains(),
          [PageType.Spell]: [{ id: 1, name: "Bolt" }],
        },
      })
    );
    expect(strFromU8(withSpell["NOTICE.md"]!)).toContain(SRD_5_2_1_STATEMENT);
    expect(readJson(withSpell, "manifest.json").notice).toEqual([
      "dnd5eCatalogue",
    ]);
  });
});
