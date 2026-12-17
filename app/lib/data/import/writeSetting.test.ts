import { describe, expect, it } from "vitest";

import writeSetting, { recordData } from "./writeSetting";
import PageType from "@/app/lib/definitions/types/PageType";
import type { SettingArchive } from "@/app/lib/import/readSettingArchive";
import type { ImportRecord } from "@/app/lib/import/importRowSchemas";
import IMPORT_ORDER from "@/app/lib/import/importOrder";

type Row = Record<string, unknown> & { id: number };

/**
 * A transaction client that keeps rows in memory: every table's `create`
 * assigns the next id (starting far from the archive's), `createMany` and
 * `update` record what they were given. Enough to check what the import
 * writes and in what order, without a database.
 */
function fakeTx() {
  const tables = new Map<string, Row[]>();
  const log: string[] = [];
  let next = 1000;
  const table = (name: string) => {
    if (!tables.has(name)) tables.set(name, []);
    return tables.get(name)!;
  };
  const tx = new Proxy(
    {},
    {
      get: (_target, name: string) => ({
        create: ({ data }: { data: Record<string, unknown> }) => {
          const row = { ...data, id: next++ };
          table(name).push(row);
          log.push(`create ${name} ${row.id}`);
          return Promise.resolve({ id: row.id });
        },
        createMany: ({ data }: { data: Record<string, unknown>[] }) => {
          for (const row of data) table(name).push({ ...row, id: next++ });
          log.push(`createMany ${name} ${data.length}`);
          return Promise.resolve({ count: data.length });
        },
        update: ({
          where,
          data,
        }: {
          where: { id: number };
          data: Record<string, unknown>;
        }) => {
          const row = table(name).find((r) => r.id === where.id)!;
          Object.assign(row, data);
          log.push(`update ${name} ${where.id}`);
          return Promise.resolve(row);
        },
      }),
    }
  );
  return { tx: tx as never, tables, log, table };
}

const record = (
  id: number,
  fields: Record<string, unknown>,
  extras: Record<string, unknown> = {}
): ImportRecord => ({ id, fields, extras: { id, ...extras } });

const empty = () =>
  Object.fromEntries(
    Object.values(PageType).map((p) => [p, []])
  ) as unknown as Record<PageType, ImportRecord[]>;

function archive(): SettingArchive {
  const records = empty();
  records[PageType.Faction] = [
    record(4, { name: "Gilda", description: "<p>Guild.</p>" }),
  ];
  records[PageType.Npc] = [
    record(
      7,
      {
        name: "Aldo",
        description:
          '<p>Of <a data-record-domain="factions" data-record-id="4">Gilda</a>, near <a data-record-domain="places" data-record-id="2">Città</a>, friend of <a data-record-domain="npc" data-record-id="99">Gone</a>.</p>',
        faction: 4,
        imageId: 11,
      },
      { zoneId: 2, poiId: 3 }
    ),
  ];
  records[PageType.DhDomain] = [record(20, { name: "Blade" })];
  records[PageType.DhClass] = [
    record(
      21,
      { name: "Bard", domainAId: 20, domainBId: 20 },
      {
        features: [
          {
            position: 1,
            name: "Song",
            text: '<p>See <a data-record-domain="dhDomains" data-record-id="20">Blade</a>.</p>',
          },
        ],
      }
    ),
  ];
  records[PageType.DhSubclass] = [
    record(
      22,
      { name: "Lore", classId: 21, spellcastTrait: "none" },
      { features: [] }
    ),
  ];
  records[PageType.DhCommunity] = [
    record(23, {
      name: "Port folk",
      communityPlaceIds: [2],
      communityFactionIds: [4],
    }),
  ];
  return {
    manifest: {} as never,
    records,
    places: [
      {
        id: 2,
        title: "Città",
        description:
          '<p>Home of <a data-record-domain="npc" data-record-id="7">Aldo</a>.</p>',
        kind: "city",
        parentId: 1,
        lat: 5,
        lng: 6,
        footprint: {
          ring: [
            [0, 0],
            [0, 1],
            [1, 1],
          ],
        },
        mapImage: null,
        mapBounds: null,
        mapInitialView: null,
        mapInitialZoom: null,
        gridColumns: null,
        gridScale: null,
        imageId: null,
        searchAliases: "Porto\ncittà",
      },
      {
        id: 1,
        title: "Kang",
        description: undefined,
        kind: "region",
        parentId: null,
        lat: null,
        lng: null,
        footprint: null,
        mapImage: "kang.png",
        mapBounds: [
          [0, 0],
          [10, 10],
        ],
        mapInitialView: null,
        mapInitialZoom: 2,
        gridColumns: 20,
        gridScale: "kingdom" as never,
        imageId: null,
      },
    ],
    landmarks: [
      {
        id: 3,
        title: "Well",
        description: undefined,
        category: "food-drink",
        zoneId: 2,
        lat: 1,
        lng: 1,
      },
    ],
    images: [],
    imageFiles: new Map(),
    mapFiles: new Map(),
    missingImages: [],
  };
}

describe("writeSetting (SPEC-033 T5)", () => {
  it("creates places parent first, then landmarks, then the domains in order", async () => {
    const { tx, log } = fakeTx();
    await writeSetting(tx, archive(), { existingRootId: null });

    const creates = log
      .filter((line) => line.startsWith("create "))
      .map((l) => l.split(" ")[1]);
    expect(creates.slice(0, 3)).toEqual(["zone", "zone", "poi"]);
    expect(creates.indexOf("faction")).toBeLessThan(creates.indexOf("npc"));
    expect(creates.indexOf("dhDomain")).toBeLessThan(
      creates.indexOf("dhClass")
    );
    expect(creates.indexOf("dhClass")).toBeLessThan(
      creates.indexOf("dhSubclass")
    );
  });

  // SPEC-043: written as `updateZoneDetails` writes them — the title dropped,
  // none stored as null (Kang's row has no key, as in an older archive).
  it("writes a place's other names without its title, and none as null", async () => {
    const { tx, table } = fakeTx();
    await writeSetting(tx, archive(), { existingRootId: null });

    const [kang, citta] = table("zone");
    expect(kang).toMatchObject({ searchAliases: null });
    expect(citta).toMatchObject({ searchAliases: "Porto" });
  });

  it("remaps every relation to the new ids, and keeps the tree", async () => {
    const { tx, table } = fakeTx();
    const maps = await writeSetting(tx, archive(), { existingRootId: null });
    const id = (domain: Parameters<typeof maps.get>[0], old: number) =>
      maps.get(domain)!.get(old)!;

    const [kang, citta] = table("zone");
    expect(kang).toMatchObject({
      title: "Kang",
      parentId: null,
      mapBounds: [
        [0, 0],
        [10, 10],
      ],
    });
    expect(citta).toMatchObject({ title: "Città", parentId: kang!.id, lat: 5 });
    expect(table("poi")[0]).toMatchObject({ zoneId: id("places", 2) });

    const [aldo] = table("npc");
    expect(aldo).toMatchObject({
      faction: id(PageType.Faction, 4),
      zoneId: id("places", 2),
      poiId: id("landmarks", 3),
    });
    expect(aldo).not.toHaveProperty("imageId");
    expect(table("dhClass")[0]).toMatchObject({
      domainAId: id(PageType.DhDomain, 20),
      domainBId: id(PageType.DhDomain, 20),
    });
    expect(table("dhSubclass")[0]).toMatchObject({
      classId: id(PageType.DhClass, 21),
      spellcastTrait: null,
    });
    expect(table("dhCommunity")[0]).toMatchObject({
      places: { connect: [{ id: id("places", 2) }] },
      factions: { connect: [{ id: id(PageType.Faction, 4) }] },
    });
  });

  it("never writes an archive id, a map key or an image into the new rows", async () => {
    const { tx, tables } = fakeTx();
    await writeSetting(tx, archive(), { existingRootId: null });
    for (const [name, rows] of tables) {
      for (const row of rows) {
        expect(row.id, name).toBeGreaterThanOrEqual(1000);
        expect(row.imageId ?? null, name).toBeNull();
        expect(row.mapImage ?? null, name).toBeNull();
      }
    }
  });

  it("gives a stored image a new row and a map its new key (T6)", async () => {
    const { tx, table } = fakeTx();
    const stored = {
      displayKey: "d.webp",
      thumbKey: "t.webp",
      mimeType: "image/webp",
      width: 4,
      height: 4,
    };
    const value = archive();
    value.places[0]!.imageId = 12;
    await writeSetting(tx, value, {
      existingRootId: null,
      images: {
        records: new Map([[11, stored]]),
        maps: new Map([["kang.png", "new-key.png"]]),
      },
    });

    const images = table("recordImage");
    expect(images).toEqual([{ ...stored, id: expect.any(Number) as number }]);
    expect(table("npc")[0]!.imageId).toBe(images[0]!.id);
    const [kang, citta] = [
      table("zone").find((z) => z.title === "Kang")!,
      table("zone").find((z) => z.title === "Città")!,
    ];
    expect(kang.mapImage).toBe("new-key.png");
    // Image 12 was not stored (missing or refused): the place has none.
    expect(citta.imageId).toBeNull();
  });

  it("rewrites record links to the new ids, and a link out of the file to plain text", async () => {
    const { tx, table } = fakeTx();
    const maps = await writeSetting(tx, archive(), { existingRootId: null });
    const aldo = table("npc")[0]!;

    expect(aldo.description).toBe(
      `<p>Of <a data-record-domain="factions" data-record-id="${maps.get(PageType.Faction)!.get(4)}">Gilda</a>, near <a data-record-domain="places" data-record-id="${maps.get("places")!.get(2)}">Città</a>, friend of Gone.</p>`
    );
    expect(table("zone")[1]!.description).toContain(
      `data-record-id="${aldo.id}"`
    );
  });

  it("creates inline rows under their new owner, with their links rewritten", async () => {
    const { tx, table } = fakeTx();
    const maps = await writeSetting(tx, archive(), { existingRootId: null });
    const [song] = table("dhClassFeature");
    expect(song).toMatchObject({
      classId: maps.get(PageType.DhClass)!.get(21),
      position: 1,
      name: "Song",
    });
    expect(song!.text).toContain(
      `data-record-id="${maps.get(PageType.DhDomain)!.get(20)}"`
    );
    expect(table("dhSubclassFeature")).toEqual([]);
  });

  it("puts the archive's root under an existing world, unpositioned", async () => {
    const { tx, table } = fakeTx();
    await writeSetting(tx, archive(), { existingRootId: 77 });
    const [kang, citta] = table("zone");
    expect(kang).toMatchObject({ parentId: 77, lat: null, lng: null });
    expect(kang).not.toHaveProperty("footprint");
    // Its children keep their own place on its map.
    expect(citta).toMatchObject({ parentId: kang!.id, lat: 5 });
  });

  it("stops at the first failure, so the transaction rolls back whole", async () => {
    const { tx } = fakeTx();
    const broken = archive();
    broken.records[PageType.Npc][0]!.fields.faction = 404;
    await expect(
      writeSetting(tx, broken, { existingRootId: null })
    ).rejects.toThrow("factions 404 has not been created");
  });
});

describe("recordData", () => {
  it("drops the image and the reveals, and writes the subclass's 'none' trait as null", () => {
    const data = recordData(
      PageType.DhSubclass,
      record(1, {
        name: "X",
        classId: 5,
        spellcastTrait: "none",
        imageId: 3,
        revealedTo: [1],
      }),
      (_domain, id) => id + 100
    );
    expect(data).toEqual({ name: "X", classId: 105, spellcastTrait: null });
  });

  it("writes an environment's adversaries through its join rows, once each", () => {
    const data = recordData(
      PageType.DhEnvironment,
      record(1, {
        name: "Woods",
        environmentAdversaryIds: [3, 3, 4],
        environmentPlaceIds: [],
      }),
      (_domain, id) => id + 100
    );
    expect(data).toMatchObject({
      adversaries: { create: [{ adversaryId: 103 }, { adversaryId: 104 }] },
      places: { connect: [] },
    });
  });

  it("writes the aliases as their column (SPEC-041 T6)", () => {
    const data = recordData(
      PageType.Spell,
      record(1, { name: "Palla di fuoco", searchAliases: "Fireball" }),
      (_domain, id) => id
    );
    expect(data).toEqual({ name: "Palla di fuoco", searchAliases: "Fireball" });
  });
});

describe("IMPORT_ORDER", () => {
  it("lists every domain once", () => {
    expect([...IMPORT_ORDER].sort()).toEqual(Object.values(PageType).sort());
  });
});
