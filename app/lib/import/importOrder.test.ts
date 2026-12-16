import { describe, expect, it } from "vitest";

import PageType from "@/app/lib/definitions/types/PageType";
import IMPORT_ORDER, { placesByDepth } from "./importOrder";
import { relationFields } from "./importRelations";

describe("IMPORT_ORDER (SPEC-033 T5)", () => {
  it("holds every domain once", () => {
    expect([...IMPORT_ORDER].sort()).toEqual(Object.values(PageType).sort());
  });

  it("creates each domain after the domains its relations point into", () => {
    const late = IMPORT_ORDER.flatMap((pageType, index) =>
      relationFields(pageType)
        .filter(({ target }) => target !== "places")
        .filter(
          ({ target }) => IMPORT_ORDER.indexOf(target as PageType) >= index
        )
        .map(({ key, target }) => `${pageType}.${key} → ${target}`)
    );
    expect(late).toEqual([]);
  });
});

describe("placesByDepth", () => {
  it("puts each place after its parent, whatever the file's order", () => {
    const places = [
      { id: 7, parentId: 3 },
      { id: 3, parentId: 1 },
      { id: 1, parentId: null },
      { id: 2, parentId: 1 },
    ];
    expect(placesByDepth(places).map(({ id }) => id)).toEqual([1, 2, 3, 7]);
  });

  it("treats a place whose parent is not in the list as a root", () => {
    expect(placesByDepth([{ id: 5, parentId: 99 }])).toEqual([
      { id: 5, parentId: 99 },
    ]);
  });
});
