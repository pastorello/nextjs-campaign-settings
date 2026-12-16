"use server";

import requireDm from "@/app/lib/auth/requireDm";
import archiveLimits from "@/app/lib/import/archiveLimits";
import type ArchiveProblem from "@/app/lib/import/ArchiveProblem";
import readSettingArchive from "@/app/lib/import/readSettingArchive";
import summarizeArchive, {
  namesByDomain,
  type ImportSummary,
} from "@/app/lib/import/summarizeArchive";
import fetchExistingNames from "./fetchExistingNames";
import { checkArchiveImages } from "./storeArchiveImages";

export type PreviewImportResult =
  | { ok: true; summary: ImportSummary }
  | { ok: false; problems: ArchiveProblem[] };

/**
 * The dry run of a setting import (SPEC-033 T4, §5 Import step 1), DM only:
 * reads the uploaded zip (`archive` in the form data) and answers what the
 * import would do, or every problem that refuses it. **Writes nothing** —
 * not to the database, not to the upload directory: it reads the archive in
 * memory, decodes each image as the import would (so a broken one is named
 * now, not after), and runs one read query per domain for the collisions.
 *
 * The import page (T6) calls this, then the write (T5) with the same file
 * once the DM confirms; the write reads the archive again rather than
 * trusting anything this returned.
 */
export default async function previewSettingImport(
  formData: FormData
): Promise<PreviewImportResult> {
  await requireDm();

  const file = formData.get("archive");
  if (!(file instanceof Blob) || file.size === 0) {
    return { ok: false, problems: [{ entry: "(archive)", code: "notAZip" }] };
  }
  // Checked before the bytes are read into memory, as well as by the reader.
  if (file.size > archiveLimits.maxArchiveBytes) {
    return {
      ok: false,
      problems: [
        {
          entry: "(archive)",
          code: "archiveTooLarge",
          detail: String(archiveLimits.maxArchiveBytes),
        },
      ],
    };
  }

  const read = readSettingArchive(new Uint8Array(await file.arrayBuffer()));
  if (!read.ok) return read;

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
