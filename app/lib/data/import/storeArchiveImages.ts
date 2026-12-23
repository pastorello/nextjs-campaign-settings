import sharp from "sharp";

import type StoredRecordImage from "@/app/lib/definitions/interfaces/images/StoredRecordImage";
import type ImageStore from "@/app/lib/storage/ImageStore";
import storeRecordImage from "@/app/lib/storage/storeRecordImage";
import processRecordImage from "@/app/lib/storage/processRecordImage";
import { MAX_IMAGE_BYTES } from "@/app/lib/storage/imageUploadRules";
import type { SettingArchive } from "@/app/lib/import/readSettingArchive";

/** What the import wrote to the image stores, before its transaction. */
export interface StoredArchiveImages {
  /** A record image's stored files, by the archive's image id. */
  records: Map<number, StoredRecordImage>;
  /** A place map's new key, by the archive's key. */
  maps: Map<string, string>;
  /** Archive paths that are not images, or not ones the app accepts. */
  rejected: string[];
}

export interface ImportImageStores {
  record: ImageStore;
  map: ImageStore;
}

/**
 * A map's content type, sniffed from its bytes (never the file name), if it
 * is one the map upload accepts. Header only: maps are stored as uploaded
 * (ADR-0008), so nothing is decoded.
 */
async function mapContentType(bytes: Buffer): Promise<string | null> {
  try {
    const { format } = await sharp(bytes, {
      limitInputPixels: false,
    }).metadata();
    if (format === "png") return "image/png";
    if (format === "jpeg") return "image/jpeg";
    if (format === "webp") return "image/webp";
    return null;
  } catch {
    return null;
  }
}

/** A map's content type if the map upload would take it, else `null`. */
export async function acceptedMapType(bytes: Buffer): Promise<string | null> {
  return bytes.byteLength > MAX_IMAGE_BYTES ? null : mapContentType(bytes);
}

/**
 * The archive paths of the images the import would refuse, found without
 * storing anything (the dry run, §5 Import step 1): each record image is run
 * through `processRecordImage` — decoded and re-encoded in memory, exactly
 * as the import will — and each map is sniffed as the map upload does. So
 * the summary names a broken image before the DM confirms. It costs one
 * decode per image; the DM chose that over finding out afterwards.
 */
export async function checkArchiveImages(
  archive: SettingArchive
): Promise<string[]> {
  const rejected: string[] = [];
  for (const image of archive.images) {
    const bytes = archive.imageFiles.get(image.file);
    if (bytes === undefined) continue;
    const result = await processRecordImage(Buffer.from(bytes));
    if (!result.ok) rejected.push(image.file);
  }
  for (const [key, bytes] of archive.mapFiles) {
    if ((await acceptedMapType(Buffer.from(bytes))) === null) {
      rejected.push(`images/maps/${key}`);
    }
  }
  return rejected;
}

/**
 * Stores an archive's images through the upload pipelines (SPEC-033 T6, §5
 * Import step 6), before the import's transaction opens: a record image is
 * re-encoded by `storeRecordImage` and gets new keys, a map is sniffed and
 * size-checked as the map upload does and gets a new key. The zip's own
 * bytes are never served. An image the pipeline refuses is left out and
 * named in `rejected`: its record is imported without it (§9, answer 10).
 *
 * A store that fails to write throws, after deleting what this call stored:
 * that is the disk, not the archive, and the import must not half-happen.
 * Files are not transactional, so the caller deletes what this returns if
 * its transaction fails (`discardArchiveImages`).
 */
export default async function storeArchiveImages(
  archive: SettingArchive,
  stores: ImportImageStores
): Promise<StoredArchiveImages> {
  const stored: StoredArchiveImages = {
    records: new Map(),
    maps: new Map(),
    rejected: [],
  };
  try {
    for (const image of archive.images) {
      const bytes = archive.imageFiles.get(image.file);
      if (bytes === undefined) continue;
      const result = await storeRecordImage(Buffer.from(bytes), stores.record);
      if (result.ok) stored.records.set(image.id, result.image);
      else if (result.error === "imageStoreFailed") {
        throw new Error(`Could not store ${image.file}`);
      } else stored.rejected.push(image.file);
    }
    for (const [key, bytes] of archive.mapFiles) {
      const buffer = Buffer.from(bytes);
      const contentType = await acceptedMapType(buffer);
      if (contentType === null) {
        stored.rejected.push(`images/maps/${key}`);
        continue;
      }
      stored.maps.set(key, await stores.map.put(buffer, contentType));
    }
  } catch (error) {
    await discardArchiveImages(stored, stores);
    throw error;
  }
  return stored;
}

/** Deletes what `storeArchiveImages` stored. Best effort: never throws. */
export async function discardArchiveImages(
  stored: StoredArchiveImages,
  stores: ImportImageStores
): Promise<void> {
  const deletions = [
    ...[...stored.records.values()].flatMap(({ displayKey, thumbKey }) => [
      stores.record.delete(displayKey),
      stores.record.delete(thumbKey),
    ]),
    ...[...stored.maps.values()].map((key) => stores.map.delete(key)),
  ];
  await Promise.allSettled(deletions);
}
