import { describe, expect, it } from "vitest";
import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from "fflate";

import readSettingArchive from "./readSettingArchive";
import archiveLimits from "./archiveLimits";
import buildSettingArchive from "@/app/lib/export/buildSettingArchive";
import PageType from "@/app/lib/definitions/types/PageType";
import SettingData from "@/app/lib/definitions/interfaces/export/SettingData";
import validSpellFixture from "@/app/lib/data/spells/validSpellFixture";
import { EXPORT_FORMAT_VERSION } from "@/app/lib/utils/export/exportManifest";

const t = (key: string) => key;

const empty = <T>(value: () => T) =>
  Object.fromEntries(
    Object.values(PageType).map((p) => [p, value()])
  ) as Record<PageType, T>;

function setting(): SettingData {
  return {
    domains: {
      ...empty(() => []),
      [PageType.Faction]: [
        { id: 4, name: "Gilda", description: "<p>Traders.</p>", imageId: 11 },
        { id: 5, name: "Mano", description: null, imageId: null },
      ],
      [PageType.Spell]: [{ ...validSpellFixture, id: 9 }],
    },
    places: [
      {
        id: 1,
        title: "Kang",
        description: null,
        kind: "region",
        parentId: null,
        lat: null,
        lng: null,
        footprint: null,
        mapImage: "kang.png",
        mapBounds: null,
        mapInitialView: null,
        mapInitialZoom: null,
        gridColumns: null,
        gridScale: null,
        imageId: null,
      },
      {
        id: 2,
        title: "Città",
        description: "<p>Port.</p>",
        kind: "city",
        parentId: 1,
        lat: 10,
        lng: 20,
        footprint: {
          ring: [
            [0, 0],
            [0, 5],
            [5, 5],
          ],
        },
        mapImage: null,
        mapBounds: null,
        mapInitialView: null,
        mapInitialZoom: null,
        gridColumns: 30,
        gridScale: "province",
        imageId: null,
        searchAliases: "Porto\nLa Città",
      },
    ],
    landmarks: [
      {
        id: 3,
        title: "Well",
        description: null,
        category: "food-drink",
        zoneId: 2,
        lat: 1,
        lng: 1,
      },
    ],
    images: [
      {
        id: 11,
        displayKey: "gilda.webp",
        mimeType: "image/webp",
        width: 4,
        height: 4,
      },
    ],
    bundles: empty(() => ({})),
  };
}

const exported = () =>
  buildSettingArchive({
    data: setting(),
    t,
    exportedAt: new Date("2026-12-16T18:00:00Z"),
    readRecordImage: () => Promise.resolve(new Uint8Array([1, 2, 3])),
    readMapImage: () => Promise.resolve(new Uint8Array([4, 5])),
  });

/** The exported archive with some files replaced (or removed: `null`). */
async function tampered(changes: Record<string, Uint8Array | string | null>) {
  const files: Zippable = unzipSync(await exported());
  for (const [name, value] of Object.entries(changes)) {
    if (value === null) delete files[name];
    else files[name] = typeof value === "string" ? strToU8(value) : value;
  }
  return zipSync(files);
}

async function editJson(
  name: string,
  edit: (json: Record<string, unknown>) => void
) {
  const files = unzipSync(await exported());
  const json = JSON.parse(strFromU8(files[name]!)) as Record<string, unknown>;
  edit(json);
  return tampered({ [name]: JSON.stringify(json) });
}

const problemsOf = (zip: Uint8Array) => {
  const result = readSettingArchive(zip);
  if (result.ok) throw new Error("expected the archive to be refused");
  return result.problems;
};

describe("readSettingArchive (SPEC-033 T4)", () => {
  it("reads back what the export wrote", async () => {
    const result = readSettingArchive(await exported());
    if (!result.ok) throw new Error(JSON.stringify(result.problems));
    const { archive } = result;

    expect(archive.manifest.formatVersion).toBe(EXPORT_FORMAT_VERSION);
    expect(archive.records[PageType.Faction].map((r) => r.id)).toEqual([4, 5]);
    expect(archive.records[PageType.Faction][0]!.fields).toMatchObject({
      name: "Gilda",
      description: "<p>Traders.</p>",
      imageId: 11,
    });
    expect(archive.records[PageType.Spell][0]!.fields.name).toBe("Aiuto");
    expect(archive.places.map((p) => [p.id, p.parentId])).toEqual([
      [1, null],
      [2, 1],
    ]);
    expect(archive.landmarks[0]).toMatchObject({ id: 3, zoneId: 2 });
    expect(archive.images).toEqual([
      {
        id: 11,
        file: "images/records/gilda.webp",
        mimeType: "image/webp",
        width: 4,
        height: 4,
      },
    ]);
    expect([...archive.imageFiles.get("images/records/gilda.webp")!]).toEqual([
      1, 2, 3,
    ]);
    expect([...archive.mapFiles.get("kang.png")!]).toEqual([4, 5]);
    expect(archive.missingImages).toEqual([]);
  });

  // SPEC-043 §5.5: a place's other names survive the round trip, and an
  // archive written before them imports its places with none.
  it("reads back a place's other names, and none from an older archive", async () => {
    const result = readSettingArchive(await exported());
    if (!result.ok) throw new Error(JSON.stringify(result.problems));
    expect(result.archive.places.map((p) => p.searchAliases)).toEqual([
      "",
      "Porto\nLa Città",
    ]);

    const older = readSettingArchive(
      await editJson("data/places.json", (json) => {
        for (const row of json.records as Record<string, unknown>[]) {
          delete row.searchAliases;
        }
      })
    );
    if (!older.ok) throw new Error(JSON.stringify(older.problems));
    expect(older.archive.places.map((p) => p.searchAliases)).toEqual([
      undefined,
      undefined,
    ]);
  });

  it("sanitises formatted text through the form's validator", async () => {
    const zip = await editJson("data/factions.json", (json) => {
      (json.records as Record<string, unknown>[])[0]!.description =
        '<p onclick="steal()">Traders<script>x</script></p>';
    });
    const result = readSettingArchive(zip);
    if (!result.ok) throw new Error(JSON.stringify(result.problems));
    const description = String(
      result.archive.records[PageType.Faction][0]!.fields.description
    );
    expect(description).not.toMatch(/onclick|script/);
  });

  it("refuses an archive with no manifest", async () => {
    expect(problemsOf(await tampered({ "manifest.json": null }))).toEqual([
      { entry: "manifest.json", code: "missingManifest" },
    ]);
  });

  it("refuses a newer format with the version it needs", async () => {
    const zip = await editJson("manifest.json", (json) => {
      json.formatVersion = EXPORT_FORMAT_VERSION + 1;
    });
    expect(problemsOf(zip)).toEqual([
      {
        entry: "manifest.json",
        code: "newerFormat",
        detail: String(EXPORT_FORMAT_VERSION + 1),
      },
    ]);
  });

  it("refuses an off-schema manifest, naming what is wrong", async () => {
    const zip = await editJson("manifest.json", (json) => {
      json.systems = ["pf2e"];
    });
    expect(problemsOf(zip)[0]).toMatchObject({
      entry: "manifest.json",
      code: "invalidManifest",
    });
  });

  it("refuses a missing data file and one that is not JSON", async () => {
    const problems = problemsOf(
      await tampered({ "data/npc.json": null, "data/spells.json": "{nope" })
    );
    expect(problems).toContainEqual({
      entry: "data/npc.json",
      code: "missingData",
    });
    expect(problems).toContainEqual({
      entry: "data/spells.json",
      code: "invalidJson",
    });
  });

  it("refuses a file whose domain is not its own", async () => {
    const zip = await editJson("data/factions.json", (json) => {
      json.domain = "npc";
    });
    expect(problemsOf(zip)[0]).toMatchObject({
      entry: "data/factions.json",
      code: "invalidFile",
    });
  });

  it("names the record and field of an invalid row, and refuses the whole import", async () => {
    const zip = await editJson("data/factions.json", (json) => {
      (json.records as Record<string, unknown>[])[1]!.name = 42;
    });
    const problems = problemsOf(zip);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatchObject({
      entry: "data/factions.json › #2 (id 5) › name",
      code: "invalidRecord",
    });
  });

  it("refuses an invalid place or landmark the same way", async () => {
    const places = await editJson("data/places.json", (json) => {
      (json.records as Record<string, unknown>[])[1]!.kind = "castle";
    });
    expect(problemsOf(places)[0]).toMatchObject({
      entry: "data/places.json › #2 (id 2) › kind",
      code: "invalidRecord",
    });
    const landmarks = await editJson("data/landmarks.json", (json) => {
      (json.records as Record<string, unknown>[])[0]!.zoneId = "two";
    });
    expect(problemsOf(landmarks)[0]).toMatchObject({ code: "invalidRecord" });
  });

  it("refuses a relation to a row the archive does not hold", async () => {
    const zip = await editJson("data/landmarks.json", (json) => {
      (json.records as Record<string, unknown>[])[0]!.zoneId = 99;
    });
    expect(problemsOf(zip)).toEqual([
      {
        entry: "data/landmarks.json › id 3 › zoneId",
        code: "missingReference",
        detail: "places 99",
      },
    ]);
  });

  it("refuses a map key that is a path", async () => {
    const zip = await editJson("data/places.json", (json) => {
      (json.records as Record<string, unknown>[])[0]!.mapImage =
        "../../etc/passwd";
    });
    expect(problemsOf(zip)[0]).toMatchObject({
      entry: "data/places.json › #1 (id 1) › mapImage",
      code: "invalidRecord",
    });
  });

  it("refuses two records of a file with the same id", async () => {
    const zip = await editJson("data/factions.json", (json) => {
      (json.records as Record<string, unknown>[])[1]!.id = 4;
    });
    expect(problemsOf(zip)).toContainEqual({
      entry: "data/factions.json › #2 (id 4)",
      code: "duplicateId",
      detail: "4",
    });
  });

  it("refuses a file whose count is not the manifest's", async () => {
    const zip = await editJson("data/factions.json", (json) => {
      (json.records as unknown[]).pop();
    });
    expect(problemsOf(zip)).toContainEqual({
      entry: "data/factions.json",
      code: "countMismatch",
      detail: "1 ≠ 2",
    });
  });

  it("refuses an archive with an unsafe entry, whatever else it holds", async () => {
    expect(problemsOf(await tampered({ "../../evil.sh": "rm -rf /" }))).toEqual(
      [{ entry: "../../evil.sh", code: "unsafePath" }]
    );
  });

  it("never inflates the Markdown, however large", async () => {
    const zip = await tampered({
      "markdown/huge.md": new Uint8Array(archiveLimits.maxDataBytes + 1),
    });
    expect(readSettingArchive(zip).ok).toBe(true);
  });

  it("imports a record without an image that is missing or too large, and lists it", async () => {
    const missing = readSettingArchive(
      await tampered({
        "images/records/gilda.webp": null,
        "images/maps/kang.png": null,
      })
    );
    if (!missing.ok) throw new Error(JSON.stringify(missing.problems));
    expect(missing.archive.images).toEqual([]);
    expect(missing.archive.missingImages).toEqual([
      "images/records/gilda.webp",
      "images/maps/kang.png",
    ]);

    const tooLarge = readSettingArchive(
      await tampered({
        "images/records/gilda.webp": new Uint8Array(
          archiveLimits.maxImageBytes + 1
        ),
      })
    );
    if (!tooLarge.ok) throw new Error(JSON.stringify(tooLarge.problems));
    expect(tooLarge.archive.missingImages).toEqual([
      "images/records/gilda.webp",
    ]);
    expect(tooLarge.archive.imageFiles.size).toBe(0);
  });

  it("lists every problem it finds, not just the first", async () => {
    const files = unzipSync(await exported());
    const factions = JSON.parse(strFromU8(files["data/factions.json"]!)) as {
      records: Record<string, unknown>[];
    };
    factions.records[0]!.name = 42;
    factions.records[1]!.name = 42;
    const problems = problemsOf(
      await tampered({
        "data/factions.json": JSON.stringify(factions),
        "data/npc.json": null,
      })
    );
    expect(problems.length).toBe(3);
  });
});

describe("search aliases through export and import (SPEC-041 T6)", () => {
  /** The test setting, with aliases on its first faction. */
  const withAliases = (searchAliases: string | null) => {
    const data = setting();
    const [gilda, ...rest] = data.domains[PageType.Faction];
    data.domains[PageType.Faction] = [{ ...gilda!, searchAliases }, ...rest];
    return buildSettingArchive({
      data,
      t,
      exportedAt: new Date("2026-12-16T18:00:00Z"),
      readRecordImage: () => Promise.resolve(new Uint8Array([1, 2, 3])),
      readMapImage: () => Promise.resolve(new Uint8Array([4, 5])),
    });
  };

  it("writes the aliases to the record's JSON and as a line of its Markdown", async () => {
    const files = unzipSync(await withAliases("Guild\nGilde"));
    const json = JSON.parse(strFromU8(files["data/factions.json"]!)) as {
      records: Record<string, unknown>[];
    };

    expect(json.records[0]!.searchAliases).toBe("Guild\nGilde");
    expect(strFromU8(files["markdown/factions/gilda.md"]!)).toContain(
      "- **common.fields.searchAliases.label:** Guild, Gilde"
    );
  });

  it("restores the aliases on import", async () => {
    const result = readSettingArchive(await withAliases("Guild\nGilde"));
    if (!result.ok) throw new Error(JSON.stringify(result.problems));

    const [gilda, mano] = result.archive.records[PageType.Faction];
    expect(gilda!.fields.searchAliases).toBe("Guild\nGilde");
    expect(mano!.fields.searchAliases).toBeNull();
  });

  it("imports the aliases through the form's validator", async () => {
    // Hand-edited: blanks, a repeat, and one equal to the name are dropped,
    // as the form drops them on save (§5.1).
    const zip = await editJson("data/factions.json", (json) => {
      (json.records as Record<string, unknown>[])[0]!.searchAliases =
        " Guild \n\nguild\nGILDA\nGilde";
    });
    const result = readSettingArchive(zip);
    if (!result.ok) throw new Error(JSON.stringify(result.problems));

    expect(
      result.archive.records[PageType.Faction][0]!.fields.searchAliases
    ).toBe("Guild\nGilde");
  });

  it("refuses an alias over the form's limit, naming the record", async () => {
    const zip = await editJson("data/factions.json", (json) => {
      (json.records as Record<string, unknown>[])[0]!.searchAliases =
        "x".repeat(101);
    });

    expect(problemsOf(zip)).toEqual([
      {
        entry: "data/factions.json › #1 (id 4) › searchAliases.0",
        code: "invalidRecord",
        detail: "searchAliasTooLong",
      },
    ]);
  });

  it("imports an export made before aliases existed as records with none", async () => {
    const zip = await editJson("data/factions.json", (json) => {
      for (const record of json.records as Record<string, unknown>[]) {
        delete record.searchAliases;
      }
    });
    const result = readSettingArchive(zip);
    if (!result.ok) throw new Error(JSON.stringify(result.problems));

    for (const record of result.archive.records[PageType.Faction]) {
      expect(record.fields.searchAliases).toBeNull();
    }
  });
});
