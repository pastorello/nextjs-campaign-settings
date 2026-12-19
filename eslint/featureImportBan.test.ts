import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

import { featureImportBan } from "./featureImportBan.mjs";

describe("featureImportBan (ADR-0030)", () => {
  const lint = async (filePath: string, code: string) => {
    const eslint = new ESLint({
      overrideConfigFile: true,
      overrideConfig: featureImportBan,
    });
    const [result] = await eslint.lintText(code, { filePath });
    // A file no config matches comes back with a null-rule "ignored" notice.
    return (result?.messages ?? [])
      .map((message) => message.ruleId)
      .filter((ruleId) => ruleId !== null);
  };
  const npcCard = 'import NpcCard from "@/app/features/npc/NpcCard";';

  it("reports a domain feature importing another domain", async () => {
    expect(await lint("app/features/spells/X.ts", npcCard)).toEqual([
      "no-restricted-imports",
    ]);
  });

  it("reports a shared feature importing a domain", async () => {
    expect(await lint("app/features/records/list/X.ts", npcCard)).toEqual([
      "no-restricted-imports",
    ]);
  });

  it("lets a feature import its own domain and a shared feature", async () => {
    const code = `${npcCard}
import Row from "@/app/features/records/list/RowActions";`;
    expect(await lint("app/features/npc/X.ts", code)).toEqual([]);
    expect(
      await lint("app/features/geography/X.ts", code.split("\n")[1]!)
    ).toEqual([]);
  });

  it("leaves the registries and tests alone", async () => {
    expect(await lint("app/features/pins/PinnedRow.tsx", npcCard)).toEqual([]);
    expect(
      await lint(
        "app/features/records/list/libraries/fiveELibraries.ts",
        npcCard
      )
    ).toEqual([]);
    expect(await lint("app/features/spells/X.test.tsx", npcCard)).toEqual([]);
  });
});
