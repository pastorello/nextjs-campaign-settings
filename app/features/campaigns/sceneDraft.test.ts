import { describe, expect, it } from "vitest";

import SceneKind from "@/app/lib/definitions/enums/campaign/SceneKind";
import DhBattleAdjustment from "@/app/lib/definitions/enums/daggerheart/DhBattleAdjustment";
import { sceneFields, toSceneDraft, toggleAdjustment } from "./sceneDraft";

const adjustment = Object.values(DhBattleAdjustment)[0] as DhBattleAdjustment;

describe("sceneDraft", () => {
  const fight = { ...toSceneDraft(undefined), kind: SceneKind.Fight };

  it("keeps a fight's adjustments and sheds another kind's", () => {
    const ticked = toggleAdjustment(fight, adjustment, true);
    expect(sceneFields(ticked, true).battleAdjustments).toEqual([adjustment]);
    expect(
      sceneFields({ ...ticked, kind: SceneKind.Explore }, true)
        .battleAdjustments
    ).toEqual([]);
  });

  it("unticks an adjustment", () => {
    const ticked = toggleAdjustment(fight, adjustment, true);
    expect(
      toggleAdjustment(ticked, adjustment, false).battleAdjustments
    ).toEqual([]);
  });

  it("writes 5e's award and no place as null", () => {
    expect(sceneFields({ ...fight, xpAward: "300" }, false)).toMatchObject({
      xpAward: 300,
      grantsHeroPoint: false,
      zoneId: null,
      description: null,
    });
  });
});
