import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import {
  INLINE_COLLECTIONS,
  LANDMARK_FIELDS,
  PLACE_FIELDS,
  archiveExtraKeys,
} from "./archiveExtras";
import PageType from "@/app/lib/definitions/types/PageType";

const schema = readFileSync(
  path.join(process.cwd(), "prisma/schema.prisma"),
  "utf8"
);

/** A model's column names, from `schema.prisma`. */
function columns(model: string): string[] {
  const body = schema.match(
    new RegExp(`^model ${model} \\{([\\s\\S]*?)^\\}`, "m")
  )?.[1];
  if (body === undefined) throw new Error(`no model ${model}`);
  return body
    .split("\n")
    .map((line) => line.trim().split(/\s+/))
    .filter(
      ([name, type]) =>
        name &&
        /^[a-z]/.test(name) &&
        /^(String|Int|Float|Boolean|Json|DateTime)\??$/.test(type ?? "")
    )
    .map(([name]) => name!);
}

describe("archiveExtras (SPEC-033 T3)", () => {
  it("lists every inline collection table in the schema", () => {
    const tables = [
      ...schema.matchAll(/^model (dh\w+(?:Feature|Experience)) \{/gm),
    ].map((match) => match[1]);
    const listed = Object.values(INLINE_COLLECTIONS).flat().length;
    expect(tables).toHaveLength(listed);
  });

  it("exports every column of an inline row but its ids", () => {
    const pairs: [PageType, string, string][] = [
      [PageType.DhClass, "features", "dhClassFeature"],
      [PageType.DhSubclass, "features", "dhSubclassFeature"],
      [PageType.DhAdversary, "experiences", "dhAdversaryExperience"],
      [PageType.DhAdversary, "features", "dhAdversaryFeature"],
      [PageType.DhEnvironment, "features", "dhEnvironmentFeature"],
    ];
    for (const [pageType, key, model] of pairs) {
      const fields = INLINE_COLLECTIONS[pageType]!.find(
        (c) => c.key === key
      )!.fields;
      const expected = columns(model).filter(
        (c) => c !== "id" && !c.endsWith("Id")
      );
      expect([...fields].sort(), model).toEqual(expected.sort());
    }
  });

  it("exports every column of a place and a landmark but timestamps", () => {
    const real = (model: string) =>
      columns(model).filter((c) => c !== "createdAt" && c !== "updatedAt");
    expect([...PLACE_FIELDS].sort()).toEqual(real("zone").sort());
    expect([...LANDMARK_FIELDS].sort()).toEqual(real("poi").sort());
  });

  it("adds the location to NPCs and deities, the collections to their owners", () => {
    expect(archiveExtraKeys(PageType.Npc)).toEqual(["zoneId", "poiId"]);
    expect(archiveExtraKeys(PageType.Deity)).toEqual(["zoneId", "poiId"]);
    expect(archiveExtraKeys(PageType.DhAdversary)).toEqual([
      "experiences",
      "features",
    ]);
    expect(archiveExtraKeys(PageType.Spell)).toEqual([]);
  });
});
