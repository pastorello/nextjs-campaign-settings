import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

import { RAW_PALETTE_CLASS, rawPaletteRule } from "./rawPaletteClasses.mjs";

/**
 * SPEC-035 §5.5: the raw-palette rule. The regex is tested on its own, then
 * the rule is run through ESLint, so a selector that esquery cannot parse
 * fails here rather than silently matching nothing.
 */
describe("RAW_PALETTE_CLASS", () => {
  const pattern = new RegExp(RAW_PALETTE_CLASS);

  it.each([
    "bg-gray-50",
    "text-blue-600 underline",
    "hover:bg-sky-100",
    "md:text-rose-700",
    "bg-white",
    "text-black",
    "from-white to-transparent",
    "bg-black/30",
    "border-l-blue-500",
    "text-green-800!",
  ])("matches %s", (value) => {
    expect(pattern.test(value)).toBe(true);
  });

  it.each([
    "bg-surface",
    "text-ink-muted",
    "border-rule-strong",
    "bg-accent text-on-accent",
    "text-sm font-bold",
    "grid-cols-2",
    "bg-whitesmoke-ish",
  ])("does not match %s", (value) => {
    expect(pattern.test(value)).toBe(false);
  });
});

describe("rawPaletteRule", () => {
  const lint = async (code: string) => {
    const eslint = new ESLint({
      overrideConfigFile: true,
      overrideConfig: { rules: { "no-restricted-syntax": rawPaletteRule } },
    });
    const [result] = await eslint.lintText(code);
    return result?.messages ?? [];
  };

  it("reports a raw class in a string literal", async () => {
    expect(await lint('const c = "p-2 bg-gray-50";')).toHaveLength(1);
  });

  it("reports a raw class in a template literal", async () => {
    expect(await lint("const c = `p-2 ${x} text-red-600`;")).toHaveLength(1);
  });

  it("accepts the semantic tokens", async () => {
    expect(await lint('const c = "bg-surface text-ink";')).toHaveLength(0);
  });
});
