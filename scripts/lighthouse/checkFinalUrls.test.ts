import { describe, expect, it } from "vitest";
import { join } from "node:path";
import {
  findWrongPageAudits,
  readReports,
  type LighthouseReport,
} from "./checkFinalUrls";

const SPELLS = "http://localhost:3000/dashboard/dnd5e/spells";

function report(
  requestedUrl: string,
  finalDisplayedUrl: string
): LighthouseReport {
  return { requestedUrl, finalDisplayedUrl };
}

describe("findWrongPageAudits (SPEC-034)", () => {
  it("passes reports that ended on the URL they asked for", () => {
    expect(findWrongPageAudits([report(SPELLS, SPELLS)])).toEqual([]);
  });

  it("ignores a trailing slash on either side", () => {
    expect(findWrongPageAudits([report(SPELLS, `${SPELLS}/`)])).toEqual([]);
  });

  it("fails a report that was redirected to /login", () => {
    const redirected = report(
      SPELLS,
      "http://localhost:3000/login?callbackUrl=%2Fdashboard%2Fdnd5e%2Fspells"
    );

    expect(findWrongPageAudits([report(SPELLS, SPELLS), redirected])).toEqual([
      {
        requestedUrl: SPELLS,
        finalUrl: redirected.finalDisplayedUrl,
        reason: "redirected",
      },
    ]);
  });

  it("fails a report redirected to another page of the dashboard", () => {
    const redirected = report(SPELLS, "http://localhost:3000/dashboard/dnd5e");

    expect(findWrongPageAudits([redirected])).toHaveLength(1);
  });

  it("fails a report whose audit ended in a runtime error", () => {
    const failed: LighthouseReport = {
      ...report(SPELLS, SPELLS),
      runtimeError: { code: "NO_FCP", message: "The page did not paint" },
    };

    expect(findWrongPageAudits([failed])).toEqual([
      {
        requestedUrl: SPELLS,
        finalUrl: SPELLS,
        reason: "runtime-error",
        detail: "NO_FCP: The page did not paint",
      },
    ]);
  });

  it("fails an empty set of reports, since nothing was audited", () => {
    expect(() => findWrongPageAudits([])).toThrow(/no Lighthouse reports/);
  });
});

describe("readReports + findWrongPageAudits on a report fixture", () => {
  it("fails a real-shaped report that audited /login with a perfect score", () => {
    const reports = readReports(join(__dirname, "fixtures", "redirected"));

    expect(reports).toHaveLength(1);
    expect(findWrongPageAudits(reports)).toEqual([
      expect.objectContaining({ requestedUrl: SPELLS, reason: "redirected" }),
    ]);
  });
});
