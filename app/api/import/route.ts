import { type NextRequest, NextResponse } from "next/server";

import requireApiDm from "@/app/lib/auth/requireApiDm";
import importSetting from "@/app/lib/data/import/importSetting";
import previewSettingImport from "@/app/lib/data/import/previewSettingImport";
import type ArchiveProblem from "@/app/lib/import/ArchiveProblem";
import archiveLimits from "@/app/lib/import/archiveLimits";

const refuse = (problem: ArchiveProblem) =>
  NextResponse.json({ ok: false, problems: [problem] }, { status: 422 });

/**
 * POST /api/import, POST /api/import?dryRun=1
 *
 * Imports a setting archive (multipart form field `archive`), or with
 * `dryRun` only answers what the import would do (SPEC-033). DM only.
 * Answers `{ ok: true, summary }`, or `{ ok: false, problems }` with a 422
 * for an archive that is refused.
 *
 * A route handler and not a Server Action (TD-175): an action's body is
 * capped at 1 MB, and one posted to a dashboard page goes through the proxy,
 * which buffers at most 10 MB. An archive with one map is past the first.
 */
export async function POST(request: NextRequest) {
  const refused = await requireApiDm();
  if (refused) return refused;

  const file = (await request.formData()).get("archive");
  if (!(file instanceof Blob) || file.size === 0) {
    return refuse({ entry: "(archive)", code: "notAZip" });
  }
  // Checked before the bytes are copied, as well as by the reader.
  if (file.size > archiveLimits.maxArchiveBytes) {
    return refuse({
      entry: "(archive)",
      code: "archiveTooLarge",
      detail: String(archiveLimits.maxArchiveBytes),
    });
  }

  const zip = new Uint8Array(await file.arrayBuffer());
  const isDryRun = request.nextUrl.searchParams.get("dryRun") === "1";
  const result = await (isDryRun
    ? previewSettingImport(zip)
    : importSetting(zip));
  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}
