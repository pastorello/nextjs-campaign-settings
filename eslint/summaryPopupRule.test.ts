import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

import { summaryPopupRule } from "./summaryPopupRule.mjs";

describe("summaryPopupRule", () => {
  const lint = async (code: string) => {
    const eslint = new ESLint({
      overrideConfigFile: true,
      overrideConfig: {
        languageOptions: {
          parserOptions: { ecmaFeatures: { jsx: true } },
        },
        rules: { "no-restricted-syntax": summaryPopupRule },
      },
    });
    const [result] = await eslint.lintText(code);
    return result?.messages ?? [];
  };

  it.each([
    'const a = <summary aria-label="Menu">x</summary>;',
    'const a = <summary aria-haspopup="menu">x</summary>;',
    "const a = <summary aria-expanded={open}>x</summary>;",
  ])("reports %s", async (code) => {
    expect(await lint(code)).toHaveLength(1);
  });

  it("leaves a plain disclosure alone", async () => {
    expect(
      await lint('const a = <summary className="font-display">x</summary>;')
    ).toHaveLength(0);
  });
});
