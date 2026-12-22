import { MAX_INT4 } from "@/app/lib/config/constants";

/**
 * A positive whole number from one URL parameter, else `null` — a filter
 * that is not an id reads as "any". The URL is the viewer's to edit, so a
 * bad value is not an error.
 */
export default function positiveIdParam(
  raw: string | string[] | undefined
): number | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === undefined || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  // Within int4 (TD-189): the ids it reads are `int4` columns.
  return id > 0 && id <= MAX_INT4 ? id : null;
}
