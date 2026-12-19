import { describe, expect, it } from "vitest";

import { adventure } from "@/.storybook/fixtures/campaigns";
import {
  adventureInfoFields,
  changeCurrencyUnit,
  toAdventureInfoDraft,
} from "./adventureInfoDraft";

describe("adventureInfoDraft", () => {
  it("keeps the stored silver when the unit changes", () => {
    const draft = {
      ...toAdventureInfoDraft(adventure),
      currencyUnit: "silver" as const,
      currencyTarget: "500",
    };
    const inGold = changeCurrencyUnit(draft, "gold");
    expect(adventureInfoFields(inGold, false).currencyTarget).toBe(500);
  });

  it("writes Daggerheart's gold target and no currency", () => {
    const draft = { ...toAdventureInfoDraft(adventure), goldTarget: "3" };
    const fields = adventureInfoFields(draft, true);
    expect(fields.goldTarget).toBe(3);
    expect(fields).not.toHaveProperty("currencyTarget");
  });
});
