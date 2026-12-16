import { describe, expect, it } from "vitest";

import toRecordJson, { toDomainJson } from "./toRecordJson";
import exportFields from "./exportFields";
import pagesConfig from "@/app/lib/config/pagesConfig";
import { fieldMeta } from "@/app/lib/config/pageMetaFields";
import PageType from "@/app/lib/definitions/types/PageType";
import ControlType from "@/app/lib/definitions/types/ControlType";
import FieldType from "@/app/lib/definitions/types/FieldType";
import PageMeta from "@/app/lib/definitions/interfaces/meta/PageMeta";
import ListItem from "@/app/lib/definitions/interfaces/ListItem";

const PAGE_TYPES = Object.values(PageType);

/** A non-empty value of the field's own shape — what a filled form saves. */
function sampleValue(key: string, meta: PageMeta): unknown {
  const many = meta.fieldType === FieldType.array;
  if (meta.optionTable !== undefined) return many ? [7, 9] : 7;
  const option = meta.options?.[0]?.value;
  if (option !== undefined) return many ? [option] : option;
  switch (meta.fieldType) {
    case FieldType.boolean:
      return true;
    case FieldType.integer:
      return 4;
    case FieldType.array:
      return [1];
    case FieldType.string:
      return meta.controlType === ControlType.RichText
        ? `<p>See <a data-record-domain="npc" data-record-id="12">Aldo</a> for ${key}.</p>`
        : `text of ${key}`;
  }
}

function filledRecord(pageType: PageType): ListItem {
  const record: ListItem = {};
  for (const key of pagesConfig[pageType].fields) {
    record[key] = key === "id" ? 31 : sampleValue(key, fieldMeta[key]!);
  }
  return record;
}

describe("toRecordJson (SPEC-033 T2)", () => {
  it.each(PAGE_TYPES)(
    "%s: carries every exported field, in page order, as stored",
    (pageType) => {
      const record = filledRecord(pageType);
      const row = toRecordJson(pageType, record);

      expect(Object.keys(row)).toEqual(exportFields(pageType));
      for (const key of exportFields(pageType)) {
        expect(row[key]).toEqual(record[key]);
      }
    }
  );

  it.each(PAGE_TYPES)(
    "%s: keeps the id and every field of the page but the reveal campaigns",
    (pageType) => {
      const row = toRecordJson(pageType, filledRecord(pageType));
      expect(row.id).toBe(31);
      const left = pagesConfig[pageType].fields.filter((key) => !(key in row));
      for (const key of left) {
        expect(["campaign", "dnd5eCampaign"]).toContain(
          fieldMeta[key]!.optionTable
        );
      }
      expect(row).not.toHaveProperty("revealedTo");
      expect(row).not.toHaveProperty("revealedTo5e");
    }
  );

  it("keeps a formatted description's HTML byte for byte, record links included", () => {
    const description =
      '<p>Born in <a data-record-domain="npc" data-record-id="12">Aldo&#39;s</a> house.</p><ul><li><strong>one</strong></li></ul>';
    const row = toRecordJson(PageType.Npc, { id: 1, name: "Bea", description });
    expect(row.description).toBe(description);
  });

  it("writes an empty field as null, never leaving the key out", () => {
    const row = toRecordJson(PageType.Npc, { id: 1, name: "Bea" });
    expect(Object.keys(row)).toEqual(exportFields(PageType.Npc));
    expect(row.description).toBeNull();
    expect(row.faction).toBeNull();
  });

  it("writes option values, not their labels", () => {
    const row = toRecordJson(PageType.Npc, { id: 1, name: "Bea", faction: 4 });
    expect(row.faction).toBe(4);
  });

  it("drops what the reader returns beyond the page's fields", () => {
    const row = toRecordJson(PageType.Faction, {
      id: 1,
      name: "Gilda",
      revealedTo: [3],
      image: { key: "abc", thumbKey: "def" },
      createdAt: "2026-01-01",
    });
    expect(Object.keys(row)).toEqual(exportFields(PageType.Faction));
    expect(row).not.toHaveProperty("image");
    expect(row).not.toHaveProperty("createdAt");
  });

  it("refuses a value that is not JSON-shaped rather than writing {}", () => {
    expect(() =>
      toRecordJson(PageType.Npc, { id: 1, name: { nested: true } })
    ).toThrow('the field "name" is not a JSON value');
    expect(() =>
      toRecordJson(PageType.Npc, { id: Number.NaN, name: "Bea" })
    ).toThrow('the field "id"');
  });

  it("survives JSON serialisation unchanged", () => {
    for (const pageType of PAGE_TYPES) {
      const row = toRecordJson(pageType, filledRecord(pageType));
      expect(JSON.parse(JSON.stringify(row))).toEqual(row);
    }
  });
});

describe("toDomainJson", () => {
  it("names the domain and keeps the records' order", () => {
    const json = toDomainJson(PageType.Faction, [
      { id: 2, name: "B" },
      { id: 1, name: "A" },
    ]);
    expect(json.domain).toBe("factions");
    expect(json.records.map((row) => row.id)).toEqual([2, 1]);
  });

  it("writes an empty domain as an empty list", () => {
    expect(toDomainJson(PageType.Spell, [])).toEqual({
      domain: "spells",
      records: [],
    });
  });
});
