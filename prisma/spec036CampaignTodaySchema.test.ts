import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

// SPEC-036 — asserted against the migration SQL, as the other schema tests
// are (spec014CalendarSchema.test.ts explains why). Verified once by hand
// against a throwaway Postgres: `migrate deploy` applied it, both CHECKs
// refused their bad row, and `migrate diff` to the schema was empty.

const migrationsDir = path.join(process.cwd(), "prisma", "migrations");
const folder = readdirSync(migrationsDir).find((name) =>
  name.endsWith("_spec036_campaign_today")
);
if (!folder) {
  throw new Error(
    "SPEC-036 migration folder (*_spec036_campaign_today) not found"
  );
}
const sql = readFileSync(
  path.join(migrationsDir, folder, "migration.sql"),
  "utf-8"
);

describe("SPEC-036 migration: the campaign's now", () => {
  it("adds a nullable hour and three columns with defaults, so existing campaigns need no backfill", () => {
    expect(sql).toMatch(/ADD COLUMN\s+"currentHour" INTEGER,/);
    expect(sql).toMatch(/"temperature" TEXT NOT NULL DEFAULT 'normal'/);
    expect(sql).toMatch(/"environment" TEXT NOT NULL DEFAULT 'plains'/);
    expect(sql).toMatch(/"weatherSeed" INTEGER NOT NULL DEFAULT 0/);
  });

  it("keeps the hour within 0–23 and the re-roll count non-negative", () => {
    expect(sql).toContain(
      `CHECK ("currentHour" IS NULL OR ("currentHour" >= 0 AND "currentHour" <= 23))`
    );
    expect(sql).toContain(`CHECK ("weatherSeed" >= 0)`);
  });

  it("drops and deletes nothing", () => {
    expect(sql).not.toMatch(/\bDROP\b|\bDELETE\b/i);
  });
});
