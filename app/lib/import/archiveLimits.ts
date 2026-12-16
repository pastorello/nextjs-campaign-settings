import { MAX_IMAGE_BYTES } from "@/app/lib/storage/imageUploadRules";

/**
 * The caps an uploaded setting archive is read under (SPEC-033 §5 edge
 * cases), checked before and while anything is decompressed: the declared
 * size of an entry first, then the bytes actually inflated, since a zip's
 * declared sizes can lie (ADR-0024). Far above a real setting — a few
 * thousand rows and a few dozen images — and far below what would exhaust
 * the server.
 */
const archiveLimits = {
  /** The upload itself, compressed. */
  maxArchiveBytes: 200 * 1024 * 1024,
  /** Entries in the zip, every kind counted (Markdown and folders too). */
  maxEntries: 20_000,
  /** `manifest.json`. */
  maxManifestBytes: 64 * 1024,
  /** One `data/<domain>.json`. */
  maxDataBytes: 32 * 1024 * 1024,
  /** One image: the upload rule both image kinds already follow. */
  maxImageBytes: MAX_IMAGE_BYTES,
  /** Everything inflated, together. */
  maxTotalBytes: 512 * 1024 * 1024,
} as const;

export type ArchiveLimits = { [K in keyof typeof archiveLimits]: number };

export default archiveLimits;
