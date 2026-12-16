import PageType from "@/app/lib/definitions/types/PageType";
import ListItem from "@/app/lib/definitions/interfaces/ListItem";
import toRecordJson from "./toRecordJson";
import { archiveExtraKeys } from "./archiveExtras";

/** Any JSON value: what a structured row of the archive may hold. */
export type JsonValue =
  string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

export type ArchiveRow = Record<string, JsonValue>;

/**
 * A stored value as JSON, for the columns the metadata does not type: a
 * place's footprint and map bounds (Prisma `Json`), an inline collection's
 * rows. Anything `JSON.stringify` would change or drop fails loudly.
 */
export function toJson(value: unknown, key: string): JsonValue {
  if (value === null || value === undefined) return null;
  if (typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (Array.isArray(value)) {
    return value.map((item, index) => toJson(item, `${key}[${index}]`));
  }
  if (
    typeof value === "object" &&
    Object.getPrototypeOf(value) === Object.prototype
  ) {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, toJson(v, `${key}.${k}`)])
    );
  }
  throw new Error(`Export: "${key}" is not a JSON value`);
}

/** A row's listed columns, in that order, each as JSON. */
export function pickColumns(
  row: Record<string, unknown>,
  columns: readonly string[]
): ArchiveRow {
  return Object.fromEntries(
    columns.map((column) => [column, toJson(row[column], column)])
  );
}

/**
 * One record as its row in `data/<domain>.json` (SPEC-033 T3): its page's
 * fields (`toRecordJson`), then what the page does not hold but the record
 * has — an NPC's or deity's location and each inline collection
 * (`archiveExtraKeys`).
 */
export default function toArchiveRow(
  pageType: PageType,
  record: ListItem
): ArchiveRow {
  return {
    ...toRecordJson(pageType, record),
    ...pickColumns(record, archiveExtraKeys(pageType)),
  };
}
