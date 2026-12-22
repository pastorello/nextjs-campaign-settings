import { describe, expect, it } from "vitest";

import { sortableKeys } from "./listConfig";
import PageType from "@/app/lib/definitions/types/PageType";

// TD-189: `getQuery` keeps a URL sort term only if its key is here, so this
// must be exactly what the list's `SortableHeader`s can send.
describe("sortableKeys", () => {
  it("is the name and the list's sortable columns", () => {
    expect(sortableKeys(PageType.Spell)).toEqual(["name", "level", "classes"]);
  });

  it("keeps location, which applyLocationSort translates", () => {
    expect(sortableKeys(PageType.Npc)).toContain("location");
    expect(sortableKeys(PageType.Deity)).toContain("location");
  });

  it("leaves out a column declared unsortable, such as a relation list", () => {
    expect(sortableKeys(PageType.Npc)).not.toContain("revealedTo");
    expect(sortableKeys(PageType.MagicItem)).not.toContain("attuned");
  });
});
