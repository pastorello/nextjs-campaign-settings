import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = join(__dirname, "..");
const OPENS_DATABASE =
  /^import (?!type )[^;]*from "[^"]*(?:connections\/prisma|\.\/prisma|generated\/prisma\/client)";/m;
const VALUE_IMPORT_OF_CLIENT =
  /^import (?:prisma |\{[^}]*\bPrismaClient\b[^}]*\} )from /m;
const SERVER_ACTION = /^"use server";/;
const GUARDED = /^import "server-only";$/m;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    if (!/\.tsx?$/.test(entry.name) || /\.(test|stories)\.tsx?$/.test(path))
      return [];
    return [path];
  });
}

/**
 * SPEC-044 T3: a module that opens the database starts with
 * `import "server-only"`, so a client component that imports it fails the
 * build. A `"use server"` module is exempt: Next ships it as a reference.
 */
describe('modules that open the database import "server-only"', () => {
  const unguarded = sourceFiles(ROOT)
    .filter((path) => {
      const source = readFileSync(path, "utf8");
      return (
        OPENS_DATABASE.test(source) &&
        VALUE_IMPORT_OF_CLIENT.test(source) &&
        !SERVER_ACTION.test(source) &&
        !GUARDED.test(source)
      );
    })
    .map((path) => relative(ROOT, path));

  it("finds none without the guard", () => {
    expect(unguarded).toEqual([]);
  });
});
