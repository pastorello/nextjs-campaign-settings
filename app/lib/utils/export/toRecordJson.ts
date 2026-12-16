import PageType from "@/app/lib/definitions/types/PageType";
import ListItem from "@/app/lib/definitions/interfaces/ListItem";
import exportFields from "./exportFields";

/** A field's value in a structured row: what the record stores, as JSON. */
export type RecordJsonValue =
  string | number | boolean | null | (string | number | boolean)[];

/**
 * One record as a structured row (SPEC-033 §5.2, T2): keyed by the field
 * names the forms post and `buildCreateSchema` validates, so an import can
 * pass a row straight through the form's own validator (§5 Import step 3).
 */
export type RecordJson = Record<string, RecordJsonValue>;

/** A domain's `data/<domain>.json`: its records, in the list's order. */
export interface DomainJson {
  domain: PageType;
  records: RecordJson[];
}

const isScalar = (value: unknown): value is string | number | boolean =>
  typeof value === "string" ||
  (typeof value === "number" && Number.isFinite(value)) ||
  typeof value === "boolean";

/**
 * A stored value as JSON. Every field type the metadata declares (string,
 * integer, boolean, array of those) is one of these today; a value of any
 * other shape would be written as `{}` or dropped by `JSON.stringify`, so
 * it fails loudly instead — the test over every page is where it would
 * surface first.
 */
function toJsonValue(value: unknown, key: string): RecordJsonValue {
  if (value === null || value === undefined) return null;
  if (isScalar(value)) return value;
  if (Array.isArray(value) && value.every(isScalar)) return [...value];
  throw new Error(`Export: the field "${key}" is not a JSON value`);
}

/**
 * One record as its structured row (SPEC-033 T2): every exported field of
 * its page (`exportFields`), in page order, with the value **as stored** —
 * option values, not their labels; a formatted description as its
 * sanitised HTML, record links and all, because the import rewrites them
 * (§5.4, Import step 5). An empty field is `null`, never left out, so every
 * row of a domain has the same keys.
 *
 * `id` is this export's own id: the import builds its remap table from it
 * and never writes it (§5 Import step 4). `imageId` likewise names the
 * record's image inside the archive (T3), not a row of the target install.
 * Anything the reader returned beyond the page's fields (image keys, the
 * reveal campaigns) is left out.
 */
export default function toRecordJson(
  pageType: PageType,
  record: ListItem
): RecordJson {
  const row: RecordJson = {};
  for (const key of exportFields(pageType)) {
    row[key] = toJsonValue(record[key], key);
  }
  return row;
}

/** A domain's records as its `data/<domain>.json` (SPEC-033 §5.2). */
export function toDomainJson(
  pageType: PageType,
  records: ListItem[]
): DomainJson {
  return {
    domain: pageType,
    records: records.map((record) => toRecordJson(pageType, record)),
  };
}
