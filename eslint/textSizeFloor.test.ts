import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

import { RAW_PALETTE_ALLOW_LIST } from "./rawPaletteAllowList.mjs";
import { rawPaletteRule } from "./rawPaletteClasses.mjs";
import { TEXT_SIZE_ALLOW_LIST } from "./textSizeAllowList.mjs";
import { SMALL_TEXT_CLASS, textSizeRule } from "./textSizeFloor.mjs";
import { summaryPopupRule } from "./summaryPopupRule.mjs";

/**
 * SPEC-038 §5.1: the 14px text floor. The regex is tested on its own, then the
 * rule is run through ESLint (so a selector esquery cannot parse fails here
 * rather than silently matching nothing), then the repo's own config is
 * resolved for a few files, because both this rule and the raw-palette rule
 * are `no-restricted-syntax` and a file keeps only one of those.
 */
describe("SMALL_TEXT_CLASS", () => {
  const pattern = new RegExp(SMALL_TEXT_CLASS);

  it.each([
    "text-xs",
    "p-2 text-xs text-ink-muted",
    "md:text-xs",
    "hover:text-xs",
    "text-xs/5",
    "text-xs!",
    "!text-xs",
    "text-[10px]",
    "text-[13px] uppercase",
    "text-[13.5px]",
    "text-[0px]",
    "text-[0.75rem]",
    "text-[.8rem]",
    "text-[0.8rem]",
    "text-[0.87rem]",
    "text-[0.8749rem]",
    "text-[10px]/4",
  ])("matches %s", (value) => {
    expect(pattern.test(value)).toBe(true);
  });

  it.each([
    "text-sm",
    "text-base",
    "text-sm/6",
    "text-[14px]",
    "text-[15px]",
    "text-[114px]",
    "text-[0.875rem]",
    "text-[0.9rem]",
    "text-[1rem]",
    "text-[1.5rem]",
    "text-ink-muted",
    "max-w-xs",
    "text-xsmall",
    "context-xs",
  ])("does not match %s", (value) => {
    expect(pattern.test(value)).toBe(false);
  });
});

describe("textSizeRule", () => {
  const lint = async (code: string) => {
    const eslint = new ESLint({
      overrideConfigFile: true,
      overrideConfig: { rules: { "no-restricted-syntax": textSizeRule } },
    });
    const [result] = await eslint.lintText(code);
    return result?.messages ?? [];
  };

  it("reports a small size in a string literal", async () => {
    expect(await lint('const c = "p-2 text-xs";')).toHaveLength(1);
  });

  it("reports a small size in a template literal", async () => {
    expect(await lint("const c = `p-2 ${x} text-[13px]`;")).toHaveLength(1);
  });

  it("accepts 14px and up", async () => {
    expect(await lint('const c = "text-sm text-[15px]";')).toHaveLength(0);
  });
});

/** The selectors a `no-restricted-syntax` entry carries, in order. */
const selectorsOf = (entry: unknown): string[] =>
  Array.isArray(entry)
    ? entry
        .slice(1)
        .map((option: unknown) =>
          typeof option === "object" && option !== null && "selector" in option
            ? String(option.selector)
            : ""
        )
    : [];

describe("the repo's ESLint config", () => {
  const eslint = new ESLint({ cwd: process.cwd() });

  const selectorsFor = async (path: string) => {
    const config: unknown = await eslint.calculateConfigForFile(path);
    const rules =
      typeof config === "object" && config !== null && "rules" in config
        ? (config.rules as Record<string, unknown>)
        : {};
    return selectorsOf(rules["no-restricted-syntax"]);
  };

  const palette = selectorsOf(rawPaletteRule);
  const textSize = selectorsOf(textSizeRule);
  // SPEC-044 T1: every block also carries the summary-as-popup ban.
  const summary = selectorsOf(summaryPopupRule);

  it("applies both rules to an ordinary app file", async () => {
    expect(await selectorsFor("app/ui/containers/DataCard.tsx")).toEqual([
      ...palette,
      ...textSize,
      ...summary,
    ]);
  });

  it("applies only the text floor to a raw-palette allow-listed file", async () => {
    expect(await selectorsFor(RAW_PALETTE_ALLOW_LIST[0]!)).toEqual([
      ...textSize,
      ...summary,
    ]);
  });

  it("applies only the palette rule to a vendored, unrendered map file", async () => {
    const vendoredMapFile = TEXT_SIZE_ALLOW_LIST.find((path) =>
      path.startsWith("app/modules/maps/components/map/")
    );
    expect(await selectorsFor(vendoredMapFile!)).toEqual([
      ...palette,
      ...summary,
    ]);
  });

  it("allow-lists only vendored map files", () => {
    for (const path of TEXT_SIZE_ALLOW_LIST) {
      expect(path).toMatch(/^app\/modules\/maps\/components\/(map|ui)\//);
    }
  });
});
