/**
 * SPEC-034's final-URL guard. An expired or rejected session cookie does not
 * make Lighthouse fail: the app redirects to `/login`, Lighthouse audits the
 * login page in place of the page it was asked for, and every budget passes.
 * This reads the reports `lhci collect` wrote and fails the job when any
 * audit ended anywhere but the URL it requested.
 *
 * Pure core (`findWrongPageAudits`, unit-tested) plus a thin CLI:
 *   tsx scripts/lighthouse/checkFinalUrls.ts [reportDir=.lighthouseci]
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/** The fields of a Lighthouse result (LHR) this guard reads. */
export interface LighthouseReport {
  requestedUrl?: string;
  finalDisplayedUrl?: string;
  runtimeError?: { code: string; message: string };
}

export interface WrongPageAudit {
  requestedUrl: string;
  finalUrl: string;
  reason: "redirected" | "runtime-error";
  detail?: string;
}

/** Origin, path and query, with a trailing slash on the path ignored. */
function normalise(url: string): string {
  const parsed = new URL(url);
  const path = parsed.pathname.replace(/\/+$/, "") || "/";
  return `${parsed.origin}${path}${parsed.search}`;
}

export function findWrongPageAudits(
  reports: readonly LighthouseReport[]
): WrongPageAudit[] {
  if (reports.length === 0) {
    throw new Error("Found no Lighthouse reports: nothing was audited.");
  }
  const wrong: WrongPageAudit[] = [];
  for (const report of reports) {
    const requestedUrl = report.requestedUrl ?? "(unknown)";
    const finalUrl = report.finalDisplayedUrl ?? "(unknown)";
    if (report.runtimeError) {
      wrong.push({
        requestedUrl,
        finalUrl,
        reason: "runtime-error",
        detail: `${report.runtimeError.code}: ${report.runtimeError.message}`,
      });
      continue;
    }
    if (
      !report.requestedUrl ||
      !report.finalDisplayedUrl ||
      normalise(report.requestedUrl) !== normalise(report.finalDisplayedUrl)
    ) {
      wrong.push({ requestedUrl, finalUrl, reason: "redirected" });
    }
  }
  return wrong;
}

/** Every `lhr-*.json` that `lhci collect` left in `dir`. */
export function readReports(dir: string): LighthouseReport[] {
  return readdirSync(dir)
    .filter((file) => /^lhr-.*\.json$/.test(file))
    .map(
      (file) =>
        JSON.parse(readFileSync(join(dir, file), "utf8")) as LighthouseReport
    );
}

function main(): void {
  const dir = process.argv[2] ?? ".lighthouseci";
  const wrong = findWrongPageAudits(readReports(dir));
  if (wrong.length === 0) {
    console.log(`checkFinalUrls: every audit in ${dir} ended where it began.`);
    return;
  }
  for (const audit of wrong) {
    const detail = audit.detail ? ` (${audit.detail})` : "";
    console.error(
      `checkFinalUrls: ${audit.requestedUrl} → ${audit.finalUrl}: ${audit.reason}${detail}`
    );
  }
  process.exitCode = 1;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main();
}
