import { describe, expect, it } from "vitest";

import {
  NONE,
  chooseAdversary,
  sceneCreatureFields,
  toSceneCreatureDraft,
} from "./sceneCreatureDraft";

describe("sceneCreatureDraft", () => {
  const empty = toSceneCreatureDraft(undefined);

  it("names an unnamed row after the adversary picked", () => {
    expect(chooseAdversary(empty, 9, "Bruto").name).toBe("Bruto");
    expect(chooseAdversary({ ...empty, name: "Capo" }, 9, "Bruto").name).toBe(
      "Capo"
    );
  });

  it("writes only the system's own fields", () => {
    const draft = { ...empty, name: "Lupo", level: "2", dhAdversaryId: 9 };
    expect(sceneCreatureFields(draft, true)).toEqual({
      name: "Lupo",
      dhAdversaryId: 9,
      statsUrl: "",
      quantity: 1,
      note: null,
      npcId: null,
    });
    expect(sceneCreatureFields(draft, false)).toMatchObject({
      level: 2,
      xpEach: null,
      challengeRating: null,
    });
    expect(empty.npcId).toBe(NONE);
  });
});
