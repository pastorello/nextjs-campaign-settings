/**
 * SPEC-034: the median of each metric per page, printed by the CI job (and
 * written to the job summary) so the baseline and every later run can be read
 * from the log without downloading the `lighthouse-report` artifact.
 *
 *   tsx scripts/lighthouse/summary.ts [reportDir=.lighthouseci]
 */
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

import { readReports, type LighthouseReport } from "./checkFinalUrls";

interface ScoredReport extends LighthouseReport {
  categories?: Record<string, { score: number | null } | undefined>;
  audits?: Record<string, { numericValue?: number } | undefined>;
}

export interface PageSummary {
  path: string;
  runs: number;
  performance: number;
  bestPractices: number;
  accessibility: number;
  lcp: number;
  cls: number;
  tbt: number;
  /** Server response time (TTFB) of the document, ms: observed, not simulated. */
  ttfb: number;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? (sorted[middle] ?? Number.NaN)
    : ((sorted[middle - 1] ?? Number.NaN) + (sorted[middle] ?? Number.NaN)) / 2;
}

export function medianSummary(reports: readonly ScoredReport[]): PageSummary[] {
  const byPath = new Map<string, ScoredReport[]>();
  for (const report of reports) {
    const path = new URL(report.requestedUrl ?? "http://unknown/").pathname;
    byPath.set(path, [...(byPath.get(path) ?? []), report]);
  }
  const score = (runs: ScoredReport[], id: string) =>
    median(runs.map((run) => run.categories?.[id]?.score ?? Number.NaN));
  const value = (runs: ScoredReport[], id: string) =>
    median(runs.map((run) => run.audits?.[id]?.numericValue ?? Number.NaN));
  return [...byPath.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([path, runs]) => ({
      path,
      runs: runs.length,
      performance: score(runs, "performance"),
      bestPractices: score(runs, "best-practices"),
      accessibility: score(runs, "accessibility"),
      lcp: value(runs, "largest-contentful-paint"),
      cls: value(runs, "cumulative-layout-shift"),
      tbt: value(runs, "total-blocking-time"),
      ttfb: value(runs, "server-response-time"),
    }));
}

export function summaryTable(rows: readonly PageSummary[]): string {
  const lines = [
    "| Page | Runs | Perf | Best practices | A11y (reported) | LCP ms | CLS | TBT ms | TTFB ms |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ...rows.map(
      (row) =>
        `| ${row.path} | ${row.runs} | ${row.performance} | ${row.bestPractices} | ${row.accessibility} | ${Math.round(row.lcp)} | ${row.cls.toFixed(3)} | ${Math.round(row.tbt)} | ${Math.round(row.ttfb)} |`
    ),
  ];
  return lines.join("\n");
}

function main(): void {
  const dir = process.argv[2] ?? ".lighthouseci";
  const table = summaryTable(medianSummary(readReports(dir)));
  console.log(`Lighthouse medians per page:\n\n${table}\n`);
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `### Lighthouse medians per page\n\n${table}\n`
    );
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main();
}
