import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import renderSettingNotice, {
  DPCGL_STATEMENT,
  SRD_5_2_1_STATEMENT,
  noticeReasons,
} from "./settingNotice";
import PageType from "@/app/lib/definitions/types/PageType";
import ListItem from "@/app/lib/definitions/interfaces/ListItem";

const domains = (filled: Partial<Record<PageType, ListItem[]>> = {}) =>
  ({
    ...Object.fromEntries(Object.values(PageType).map((p) => [p, []])),
    ...filled,
  }) as Record<PageType, ListItem[]>;

describe("settingNotice (SPEC-033 T3)", () => {
  it("quotes the statement NOTICE.md at the repository root holds", () => {
    const notice = readFileSync(path.join(process.cwd(), "NOTICE.md"), "utf8");
    expect(notice.replace(/\s+/g, " ")).toContain(SRD_5_2_1_STATEMENT);
  });

  it("needs no notice for a setting of the DM's own world only", () => {
    const own = domains({ [PageType.Npc]: [{ id: 1, name: "Bea" }] });
    expect(noticeReasons(own)).toEqual([]);
    expect(renderSettingNotice(own)).toBeNull();
  });

  it.each([PageType.Spell, PageType.MagicItem, PageType.Treasure])(
    "attributes the SRD 5.2.1 when there are %s",
    (pageType) => {
      const setting = domains({ [pageType]: [{ id: 1, name: "X" }] });
      expect(noticeReasons(setting)).toEqual(["dnd5eCatalogue"]);
      expect(renderSettingNotice(setting)).toContain(SRD_5_2_1_STATEMENT);
    }
  );

  it("lists the records marked as SRD references, without the 5e statement", () => {
    const setting = domains({
      [PageType.DhClass]: [
        { id: 1, name: "Bard", origin: "srdReference" },
        { id: 2, name: "Mine", origin: "homebrew" },
      ],
    });
    expect(noticeReasons(setting)).toEqual(["srdReference"]);
    const notice = renderSettingNotice(setting)!;
    expect(notice).toContain("- classes: Bard");
    expect(notice).not.toContain("Mine");
    expect(notice).not.toContain(SRD_5_2_1_STATEMENT);
    // The DPCGL attribution (§4.1), with the licence's link.
    expect(notice).toContain(DPCGL_STATEMENT);
    expect(notice).toContain("https://darringtonpress.com/license/");
  });

  it("attributes nothing to Darrington Press for 5e records alone", () => {
    const notice = renderSettingNotice(
      domains({ [PageType.Spell]: [{ id: 1, name: "X" }] })
    )!;
    expect(notice).not.toContain(DPCGL_STATEMENT);
  });
});
