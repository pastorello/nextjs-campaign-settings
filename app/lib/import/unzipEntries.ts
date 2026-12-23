import { Unzip, UnzipInflate } from "fflate";

import type ArchiveProblem from "./ArchiveProblem";
import type { ArchiveLimits } from "./archiveLimits";

/**
 * How much of the zip is read at a time. DEFLATE inflates at most about
 * 1032 to 1, so one slice adds at most some 16 MB before the caps are
 * checked again.
 */
const SLICE_BYTES = 16 * 1024;

/**
 * `UnzipInflate` with the `terminate` it lacks (TD-174). `Unzip` goes on
 * pushing a cut-off entry's bytes until the next entry starts: here they are
 * dropped, not inflated.
 */
class StoppableInflate extends UnzipInflate {
  private stopped = false;

  terminate() {
    this.stopped = true;
  }

  override push(chunk: Uint8Array, final: boolean) {
    if (!this.stopped) super.push(chunk, final);
  }
}

/**
 * Whether a zip entry's name is safe to think of as a path: relative, with
 * forward slashes, no `.`/`..` segment, no drive letter, no NUL. An entry
 * that fails refuses the **whole** archive (zip-slip, §5 edge cases): a
 * file that tries to climb out of the archive says something about all of
 * it. Nothing is ever extracted to disk; this is about trusting the file.
 */
export function isSafeEntryName(name: string): boolean {
  if (name === "" || name.includes("\\") || name.includes("\0")) return false;
  if (name.startsWith("/") || /^[A-Za-z]:/.test(name)) return false;
  return name
    .replace(/\/$/, "")
    .split("/")
    .every((segment) => segment !== "" && segment !== "." && segment !== "..");
}

/**
 * How many bytes an entry may inflate to, or `null` to skip it unread. The
 * reader decides by exact expected name (§5 edge cases); everything else —
 * Markdown, `NOTICE.md`, folders, anything unknown — is never decompressed.
 */
export type EntryCap = (name: string) => number | null;

export interface UnzippedEntries {
  entries: Map<string, Uint8Array>;
  /** Wanted entries left out because they were over their cap. */
  oversized: Set<string>;
  problems: ArchiveProblem[];
}

/**
 * Reads the wanted entries of an uploaded zip into memory (ADR-0024), under
 * `limits`. Pushes the zip through `fflate`'s `Unzip` in small slices, so
 * every entry's name and declared size are seen before a byte of it is
 * inflated, and the bytes actually inflated are counted as they come: an
 * entry that outgrows its cap is cut off within a slice, whatever it
 * declared, and the first problem stops the reading (TD-174). `capFor` returns a cap; `isFatal` says
 * whether an oversized entry refuses the archive (a data file) or is only
 * left out (an image, imported without it — §9, answer 10).
 *
 * Any problem in `problems` refuses the archive; `entries` is then
 * incomplete and must not be used.
 */
export default function unzipEntries(
  zip: Uint8Array,
  limits: ArchiveLimits,
  capFor: EntryCap,
  isFatal: (name: string) => boolean
): UnzippedEntries {
  const entries = new Map<string, Uint8Array>();
  const oversized = new Set<string>();
  const problems: ArchiveProblem[] = [];
  if (zip.byteLength > limits.maxArchiveBytes) {
    problems.push({
      entry: "(archive)",
      code: "archiveTooLarge",
      detail: String(limits.maxArchiveBytes),
    });
    return { entries, oversized, problems };
  }

  let count = 0;
  let total = 0;
  const seen = new Set<string>();
  const tooLarge = (name: string) => {
    if (isFatal(name)) {
      problems.push({
        entry: name,
        code: "entryTooLarge",
        detail: String(capFor(name)),
      });
    } else {
      oversized.add(name);
    }
  };

  const unzip = new Unzip((file) => {
    if (problems.length > 0) return;
    count += 1;
    if (count > limits.maxEntries) {
      problems.push({
        entry: "(archive)",
        code: "tooManyEntries",
        detail: String(limits.maxEntries),
      });
      return;
    }
    if (!isSafeEntryName(file.name)) {
      problems.push({ entry: file.name, code: "unsafePath" });
      return;
    }
    if (seen.has(file.name)) {
      problems.push({ entry: file.name, code: "duplicateEntry" });
      return;
    }
    seen.add(file.name);

    const cap = capFor(file.name);
    if (cap === null) return;
    if (file.originalSize !== undefined && file.originalSize > cap) {
      tooLarge(file.name);
      return;
    }

    const chunks: Uint8Array[] = [];
    let size = 0;
    // `terminate` stops the inflating, but not the data of a stored
    // (uncompressed) entry, nor the rest of what is being handed over.
    let stopped = false;
    const stop = () => {
      stopped = true;
      file.terminate();
    };
    file.ondata = (error, chunk, final) => {
      if (stopped) return;
      if (error) {
        stop();
        problems.push({
          entry: file.name,
          code: "unreadableZip",
          detail: error.message,
        });
        return;
      }
      size += chunk.byteLength;
      total += chunk.byteLength;
      if (total > limits.maxTotalBytes) {
        problems.push({
          entry: "(archive)",
          code: "archiveTooLarge",
          detail: String(limits.maxTotalBytes),
        });
        stop();
        return;
      }
      if (size > cap) {
        stop();
        tooLarge(file.name);
        return;
      }
      chunks.push(chunk);
      if (final) entries.set(file.name, concat(chunks, size));
    };
    file.start();
  });
  unzip.register(StoppableInflate);

  try {
    let offset = 0;
    do {
      const end = offset + SLICE_BYTES;
      unzip.push(zip.subarray(offset, end), end >= zip.byteLength);
      offset = end;
    } while (offset < zip.byteLength && problems.length === 0);
  } catch (error) {
    // After an entry's own problem, `Unzip` may throw too: one is enough.
    if (problems.length === 0) {
      problems.push({
        entry: "(archive)",
        code: "unreadableZip",
        detail: error instanceof Error ? error.message : String(error),
      });
    }
  }
  if (problems.length === 0 && count === 0) {
    problems.push({ entry: "(archive)", code: "notAZip" });
  }
  return { entries, oversized, problems };
}

function concat(chunks: Uint8Array[], size: number): Uint8Array {
  if (chunks.length === 1) return chunks[0]!;
  const out = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}
