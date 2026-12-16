import { strFromU8 } from "fflate";
import type { z } from "zod";

import PageType from "@/app/lib/definitions/types/PageType";
import {
  EXPORT_DOMAINS,
  readManifest,
  type ExportManifest,
} from "@/app/lib/utils/export/exportManifest";
import archiveLimits, { type ArchiveLimits } from "./archiveLimits";
import type ArchiveProblem from "./ArchiveProblem";
import unzipEntries from "./unzipEntries";
import checkArchiveRelations from "./checkArchiveRelations";
import {
  dataFileSchema,
  imageRowSchema,
  landmarkRowSchema,
  parseRecordRow,
  placeRowSchema,
  type ImportImage,
  type ImportLandmark,
  type ImportPlace,
  type ImportRecord,
} from "./importRowSchemas";

const PAGE_TYPES = Object.values(PageType);
const MANIFEST = "manifest.json";
const IMAGES = "data/images.json";
const DATA_FILES = new Set([
  ...EXPORT_DOMAINS.map((domain) => `data/${domain}.json`),
  IMAGES,
]);
const IMAGE_FILE = /^images\/(records|maps)\/[A-Za-z0-9][A-Za-z0-9._-]*$/;

/**
 * An uploaded setting archive, read and validated, nothing written
 * (SPEC-033 T4). Every row has passed its validator and carries the
 * archive's own ids, which T5 remaps. Images are the bytes as uploaded —
 * not yet re-encoded, so never to be served (§5 Import step 6).
 */
export interface SettingArchive {
  manifest: ExportManifest;
  records: Record<PageType, ImportRecord[]>;
  places: ImportPlace[];
  landmarks: ImportLandmark[];
  /** The record images whose file is in the archive and within its cap. */
  images: ImportImage[];
  /** Their bytes, by archive path (`images/records/<key>`). */
  imageFiles: Map<string, Uint8Array>;
  /** Place maps' bytes, by key (`images/maps/<key>`). */
  mapFiles: Map<string, Uint8Array>;
  /**
   * Image files a record or place names but the archive does not hold, or
   * holds over the size cap: those records are imported without them, and
   * the summary lists them (§9, answer 10).
   */
  missingImages: string[];
}

export type ReadArchiveResult =
  | { ok: true; archive: SettingArchive }
  | { ok: false; problems: ArchiveProblem[] };

const capFor =
  (limits: ArchiveLimits) =>
  (name: string): number | null => {
    if (name === MANIFEST) return limits.maxManifestBytes;
    if (DATA_FILES.has(name)) return limits.maxDataBytes;
    if (IMAGE_FILE.test(name)) return limits.maxImageBytes;
    return null;
  };

const issuesOf = (error: z.ZodError) =>
  error.issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  }));

/** `data/npc.json › #3 (id 12) › name`: where in the file a problem is. */
const where = (file: string, index: number, row: unknown, path = "") => {
  const id =
    typeof row === "object" && row !== null && "id" in row
      ? ` (id ${String(row.id)})`
      : "";
  return `${file} › #${index + 1}${id}${path ? ` › ${path}` : ""}`;
};

/**
 * Reads an uploaded setting archive without writing anything (SPEC-033 T4,
 * §5 Import steps 1 and 3), and refuses it whole — naming every problem it
 * found, not just the first — when:
 *
 * - the zip is too large, unreadable, or not a zip; has too many entries;
 *   has an entry whose name is not a safe relative path (zip-slip), twice
 *   the same name, or a data file over its cap — declared or inflated;
 * - `manifest.json` is missing, of a newer format, or off-schema;
 * - a data file is missing, is not JSON, or is not `{ domain, records }`;
 * - a record fails its validator (the create form's, for a domain), or two
 *   records of a file share an id;
 * - a file's record count is not the manifest's.
 *
 * Only entries with an expected exact name are inflated; the Markdown and
 * anything else are never read. An image that is too large or missing does
 * not refuse the archive: it is listed in `missingImages`.
 *
 * - a relation points at an id the file does not hold, the place tree has a
 *   cycle, or a record's landmark is not in its place
 *   (`checkArchiveRelations`).
 */
export default function readSettingArchive(
  zip: Uint8Array,
  limits: ArchiveLimits = archiveLimits
): ReadArchiveResult {
  const unzipped = unzipEntries(
    zip,
    limits,
    capFor(limits),
    (name) => !name.startsWith("images/")
  );
  if (unzipped.problems.length > 0) {
    return { ok: false, problems: unzipped.problems };
  }
  const { entries, oversized } = unzipped;
  const problems: ArchiveProblem[] = [];

  // --- The manifest, before anything else is trusted ----------------------
  const manifestBytes = entries.get(MANIFEST);
  if (manifestBytes === undefined) {
    return {
      ok: false,
      problems: [{ entry: MANIFEST, code: "missingManifest" }],
    };
  }
  const manifestJson = parseJson(manifestBytes);
  if (!manifestJson.ok) {
    return { ok: false, problems: [{ entry: MANIFEST, code: "invalidJson" }] };
  }
  const manifestRead = readManifest(manifestJson.value);
  if (!manifestRead.ok) {
    return {
      ok: false,
      problems:
        manifestRead.reason === "newerVersion"
          ? [
              {
                entry: MANIFEST,
                code: "newerFormat",
                detail: String(manifestRead.formatVersion),
              },
            ]
          : manifestRead.issues.map((detail) => ({
              entry: MANIFEST,
              code: "invalidManifest" as const,
              detail,
            })),
    };
  }
  const manifest = manifestRead.manifest;

  // --- Each data file -----------------------------------------------------
  const rowsOf = (domain: string): unknown[] | null => {
    const file = `data/${domain}.json`;
    const bytes = entries.get(file);
    if (bytes === undefined) {
      problems.push({ entry: file, code: "missingData" });
      return null;
    }
    const json = parseJson(bytes);
    if (!json.ok) {
      problems.push({ entry: file, code: "invalidJson" });
      return null;
    }
    const envelope = dataFileSchema(domain).safeParse(json.value);
    if (!envelope.success) {
      problems.push({
        entry: file,
        code: "invalidFile",
        detail: issuesOf(envelope.error)
          .map((i) => `${i.path || "(root)"}: ${i.message}`)
          .join("; "),
      });
      return null;
    }
    const records = envelope.data.records;
    const expected = (manifest.counts as Record<string, number>)[domain];
    if (expected !== undefined && expected !== records.length) {
      problems.push({
        entry: file,
        code: "countMismatch",
        detail: `${records.length} ≠ ${expected}`,
      });
    }
    return records;
  };

  /** Validates every row of a file, reporting each failing field. */
  const parseRows = <T extends { id: number }>(
    domain: string,
    parse: (
      row: unknown
    ) => { success: true; data: T } | { success: false; error: z.ZodError }
  ): T[] => {
    const file = `data/${domain}.json`;
    const rows = rowsOf(domain);
    if (rows === null) return [];
    const parsed: T[] = [];
    const ids = new Set<number>();
    rows.forEach((row, index) => {
      const result = parse(row);
      if (!result.success) {
        for (const issue of issuesOf(result.error)) {
          problems.push({
            entry: where(file, index, row, issue.path),
            code: "invalidRecord",
            detail: issue.message,
          });
        }
        return;
      }
      if (ids.has(result.data.id)) {
        problems.push({
          entry: where(file, index, row),
          code: "duplicateId",
          detail: String(result.data.id),
        });
        return;
      }
      ids.add(result.data.id);
      parsed.push(result.data);
    });
    return parsed;
  };

  const records = Object.fromEntries(
    PAGE_TYPES.map((pageType) => [
      pageType,
      parseRows(pageType, (row) => parseRecordRow(pageType, row)),
    ])
  ) as Record<PageType, ImportRecord[]>;
  const places = parseRows("places", (row) => placeRowSchema.safeParse(row));
  const landmarks = parseRows("landmarks", (row) =>
    landmarkRowSchema.safeParse(row)
  );
  const allImages = parseRows("images", (row) => imageRowSchema.safeParse(row));

  if (problems.length > 0) return { ok: false, problems };

  // --- Relations between the rows (T5) ------------------------------------
  const relationProblems = checkArchiveRelations({
    records,
    places,
    landmarks,
  });
  if (relationProblems.length > 0) {
    return { ok: false, problems: relationProblems };
  }

  // --- Images: what is there, and what is named but missing ---------------
  const missing = new Set(manifest.missingImages);
  const imageFiles = new Map<string, Uint8Array>();
  const images = allImages.filter((image) => {
    const bytes = entries.get(image.file);
    if (bytes === undefined || oversized.has(image.file)) {
      missing.add(image.file);
      return false;
    }
    imageFiles.set(image.file, bytes);
    return true;
  });
  const imageIds = new Set(allImages.map(({ id }) => id));
  for (const record of Object.values(records).flat()) {
    const imageId = record.fields.imageId;
    if (typeof imageId === "number" && !imageIds.has(imageId)) {
      missing.add(`data/images.json › id ${imageId}`);
    }
  }
  const mapFiles = new Map<string, Uint8Array>();
  for (const { mapImage } of places) {
    if (mapImage === null || mapFiles.has(mapImage)) continue;
    const path = `images/maps/${mapImage}`;
    const bytes = entries.get(path);
    if (bytes === undefined || oversized.has(path)) missing.add(path);
    else mapFiles.set(mapImage, bytes);
  }

  return {
    ok: true,
    archive: {
      manifest,
      records,
      places,
      landmarks,
      images,
      imageFiles,
      mapFiles,
      missingImages: [...missing],
    },
  };
}

function parseJson(
  bytes: Uint8Array
): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(strFromU8(bytes)) as unknown };
  } catch {
    return { ok: false };
  }
}
