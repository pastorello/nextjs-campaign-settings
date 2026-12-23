import "server-only";

import type ArchiveProblem from "@/app/lib/import/ArchiveProblem";
import readSettingArchive from "@/app/lib/import/readSettingArchive";
import summarizeArchive, {
  namesByDomain,
  type ImportSummary,
} from "@/app/lib/import/summarizeArchive";
import checkRootMap from "./checkRootMap";
import fetchExistingNames from "./fetchExistingNames";
import { checkArchiveImages } from "./storeArchiveImages";

export type PreviewImportResult =
  | { ok: true; summary: ImportSummary }
  | { ok: false; problems: ArchiveProblem[] };

/**
 * The dry run of a setting import (SPEC-033 T4, §5 Import step 1):
 * reads the uploaded zip and answers what the import would do, or every
 * problem that refuses it. **Writes nothing** — not to the database, not to
 * the upload directory: it reads the archive in memory, decodes each image as
 * the import would (so a broken one is named now, not after), and runs one
 * read query per domain for the collisions. Its one caller, `POST
 * /api/import?dryRun=1`, checks that it is the DM's (TD-175).
 *
 * The import page (T6) calls this, then the write (T5) with the same file
 * once the DM confirms; the write reads the archive again rather than
 * trusting anything this returned.
 */
export default async function previewSettingImport(
  zip: Uint8Array
): Promise<PreviewImportResult> {
  const read = readSettingArchive(zip);
  if (!read.ok) return read;
  const rootProblems = await checkRootMap(read.archive);
  if (rootProblems.length > 0) return { ok: false, problems: rootProblems };

  const collisions = await fetchExistingNames(namesByDomain(read.archive));
  const summary = summarizeArchive(read.archive, collisions);
  // Images the upload pipeline would refuse, decoded in memory, never stored.
  const refused = await checkArchiveImages(read.archive);
  return {
    ok: true,
    summary: {
      ...summary,
      missingImages: [...summary.missingImages, ...refused],
    },
  };
}
