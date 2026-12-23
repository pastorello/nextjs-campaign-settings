import { describe, expect, it } from "vitest";

import PageType from "@/app/lib/definitions/types/PageType";
import checkArchiveRelations, {
  type ArchiveRows,
} from "./checkArchiveRelations";
import type { ImportPlace, ImportRecord } from "./importRowSchemas";

const place = (id: number, parentId: number | null): ImportPlace => ({
  id,
  title: `Place ${id}`,
  description: "",
  kind: parentId === null ? "region" : "city",
  parentId,
  lat: null,
  lng: null,
  footprint: null,
  mapImage: null,
  mapBounds: null,
  mapInitialView: null,
  mapInitialZoom: null,
  gridColumns: null,
  gridScale: null,
  imageId: null,
});

const record = (
  id: number,
  fields: Record<string, unknown> = {},
  extras: Record<string, unknown> = {}
): ImportRecord => ({ id, fields, extras });

function rows(edit: (rows: ArchiveRows) => void = () => {}): ArchiveRows {
  const records = Object.fromEntries(
    Object.values(PageType).map((p) => [p, []])
  ) as unknown as Record<PageType, ImportRecord[]>;
  records[PageType.Faction] = [record(4)];
  records[PageType.Npc] = [record(8, { faction: 4 }, { zoneId: 2, poiId: 3 })];
  records[PageType.DhCommunity] = [
    record(6, { communityPlaceIds: [1, 2], communityFactionIds: [4] }),
  ];
  const value: ArchiveRows = {
    records,
    places: [place(1, null), place(2, 1)],
    landmarks: [
      {
        id: 3,
        title: "Well",
        description: "",
        category: "food-drink",
        zoneId: 2,
        lat: 0,
        lng: 0,
      },
    ],
  };
  edit(value);
  return value;
}

describe("checkArchiveRelations (SPEC-033 T5)", () => {
  it("accepts an archive whose relations all point inside it", () => {
    expect(checkArchiveRelations(rows())).toEqual([]);
  });

  it("refuses a relation field naming an id the file does not hold", () => {
    const problems = checkArchiveRelations(
      rows((r) => {
        r.records[PageType.Npc][0]!.fields.faction = 40;
        r.records[PageType.DhCommunity][0]!.fields.communityPlaceIds = [1, 9];
      })
    );
    expect(problems).toEqual([
      {
        entry: "data/npc.json › id 8 › faction",
        code: "missingReference",
        detail: "factions 40",
      },
      {
        entry: "data/communities.json › id 6 › communityPlaceIds",
        code: "missingReference",
        detail: "places 9",
      },
    ]);
  });

  it("refuses a location outside the file, and a landmark in another place", () => {
    const missing = checkArchiveRelations(
      rows((r) => {
        r.records[PageType.Npc][0]!.extras = { zoneId: 50, poiId: 30 };
      })
    );
    expect(missing.map(({ code, detail }) => [code, detail])).toEqual([
      ["missingReference", "places 50"],
      ["missingReference", "landmarks 30"],
    ]);
    const mismatch = checkArchiveRelations(
      rows((r) => {
        r.records[PageType.Npc][0]!.extras = { zoneId: 1, poiId: 3 };
      })
    );
    expect(mismatch).toEqual([
      { entry: "data/npc.json › id 8 › poiId", code: "locationMismatch" },
    ]);
  });

  it("refuses a missing parent, a landmark's missing place and a cycle", () => {
    const problems = checkArchiveRelations(
      rows((r) => {
        r.places = [place(1, 2), place(2, 1), place(5, 77)];
        r.landmarks[0]!.zoneId = 88;
        r.records[PageType.Npc] = [];
      })
    );
    expect(problems.map(({ entry, code }) => [entry, code])).toEqual([
      ["data/places.json › id 5 › parentId", "missingReference"],
      ["data/landmarks.json › id 3 › zoneId", "missingReference"],
      ["data/places.json › id 1 › parentId", "placeCycle"],
      ["data/places.json › id 2 › parentId", "placeCycle"],
    ]);
  });

  it("refuses one image named by two rows (T6)", () => {
    const problems = checkArchiveRelations(
      rows((r) => {
        r.records[PageType.Faction][0]!.fields.imageId = 11;
        r.places[1]!.imageId = 11;
      })
    );
    expect(problems).toEqual([
      {
        entry: "data/places.json › id 2 › imageId",
        code: "sharedImage",
        detail: "data/factions.json › id 4 › imageId",
      },
    ]);
  });

  it("refuses a second place with no parent (TD-176)", () => {
    expect(
      checkArchiveRelations(rows((r) => r.places.push(place(5, null))))
    ).toEqual([
      {
        entry: "data/places.json › id 5 › parentId",
        code: "severalRoots",
        detail: "Place 5",
      },
    ]);
  });

  it("refuses a root that is not a region (TD-176)", () => {
    expect(
      checkArchiveRelations(
        rows((r) => {
          r.places[0]!.kind = "city";
        })
      )
    ).toEqual([
      {
        entry: "data/places.json › id 1 › kind",
        code: "rootNotRegion",
        detail: "city",
      },
    ]);
  });
});
