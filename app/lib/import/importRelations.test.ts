import { describe, expect, it } from "vitest";

import PageType from "@/app/lib/definitions/types/PageType";
import { fieldMeta } from "@/app/lib/config/pageMetaFields";
import exportFields from "@/app/lib/utils/export/exportFields";
import { RECORD_LINK_DOMAINS } from "@/app/lib/definitions/types/RecordLinkDomain";
import {
  LINK_DOMAIN_TARGETS,
  RELATION_TARGETS,
  UNEXPORTED_TABLES,
  relationFields,
} from "./importRelations";

describe("importRelations (SPEC-033 T5)", () => {
  it("maps every table an exported field reads, or knows it is not exported", () => {
    const unmapped = Object.values(PageType).flatMap((pageType) =>
      exportFields(pageType).flatMap((key) => {
        const table = fieldMeta[key]?.optionTable;
        if (table === undefined) return [];
        if (RELATION_TARGETS[table] !== undefined) return [];
        if (UNEXPORTED_TABLES.has(table)) return [];
        return [`${pageType}.${key} → ${table}`];
      })
    );
    expect(unmapped).toEqual([]);
  });

  it("lists a page's relations with their target and arity", () => {
    expect(relationFields(PageType.Npc)).toEqual([
      { key: "faction", target: PageType.Faction, many: false },
    ]);
    expect(relationFields(PageType.DhCommunity)).toEqual(
      expect.arrayContaining([
        { key: "communityPlaceIds", target: "places", many: true },
      ])
    );
    expect(relationFields(PageType.Spell)).toEqual([]);
  });

  it("knows the archive domain of every record-link domain", () => {
    for (const domain of RECORD_LINK_DOMAINS) {
      expect(LINK_DOMAIN_TARGETS[domain]).toBeDefined();
    }
  });
});
