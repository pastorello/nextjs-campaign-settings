import { describe, expect, it } from "vitest";
import { medianSummary, summaryTable } from "./summary";

function lhr(url: string, perf: number, lcp: number, tbt: number, ttfb = 20) {
  return {
    requestedUrl: url,
    categories: {
      performance: { score: perf },
      "best-practices": { score: 1 },
      accessibility: { score: 0.98 },
    },
    audits: {
      "largest-contentful-paint": { numericValue: lcp },
      "cumulative-layout-shift": { numericValue: 0 },
      "total-blocking-time": { numericValue: tbt },
      "server-response-time": { numericValue: ttfb },
    },
  };
}

const SPELLS = "http://localhost:3000/dashboard/dnd5e/spells";
const MAP = "http://localhost:3000/dashboard/dnd5e/geography";

describe("medianSummary (SPEC-034)", () => {
  it("takes each metric's median across a page's runs", () => {
    const rows = medianSummary([
      lhr(SPELLS, 0.9, 300, 50),
      lhr(SPELLS, 1, 900, 10),
      lhr(SPELLS, 0.95, 400, 30),
    ]);

    expect(rows).toEqual([
      {
        path: "/dashboard/dnd5e/spells",
        runs: 3,
        performance: 0.95,
        bestPractices: 1,
        accessibility: 0.98,
        lcp: 400,
        cls: 0,
        tbt: 30,
        ttfb: 20,
      },
    ]);
  });

  it("keeps one row per page, sorted by path", () => {
    const rows = medianSummary([lhr(SPELLS, 1, 1, 1), lhr(MAP, 1, 1, 1)]);

    expect(rows.map((row) => row.path)).toEqual([
      "/dashboard/dnd5e/geography",
      "/dashboard/dnd5e/spells",
    ]);
  });

  it("renders a Markdown table", () => {
    const table = summaryTable(medianSummary([lhr(SPELLS, 1, 412.6, 7.2)]));

    expect(table).toContain("| /dashboard/dnd5e/spells | 1 |");
    expect(table).toContain("| 413 |");
    expect(table).toContain("| 7 | 20 |");
  });
});
