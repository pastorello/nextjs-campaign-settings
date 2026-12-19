import { describe, expect, it } from "vitest";

import { NONE, chooseLink, lootFields, toLootDraft } from "./lootDraft";

describe("lootDraft", () => {
  const empty = toLootDraft(undefined, "silver");

  it("starts a new row at quantity 1 with no links", () => {
    expect(empty).toMatchObject({
      quantity: "1",
      value: "",
      magicItemId: NONE,
    });
  });

  it("clears the other link of the group when one is picked", () => {
    const withTreasure = chooseLink(empty, "treasureId", 6);
    expect(chooseLink(withTreasure, "magicItemId", 3)).toMatchObject({
      magicItemId: 3,
      treasureId: NONE,
    });
  });

  it("keeps the other links when none is picked", () => {
    const withArmor = chooseLink(empty, "dhArmorId", 2);
    expect(chooseLink(withArmor, "dhWeaponId", NONE)).toMatchObject({
      dhArmorId: 2,
      dhWeaponId: NONE,
    });
  });

  it("leaves the other system's links alone", () => {
    const withItem = chooseLink(empty, "magicItemId", 3);
    expect(chooseLink(withItem, "dhLootId", 4)).toMatchObject({
      magicItemId: 3,
      dhLootId: 4,
    });
  });

  it("writes only the system's own fields", () => {
    const draft = { ...empty, gold: "12", value: "5", dhLootId: 4 };
    expect(lootFields(draft, true, "silver")).toEqual({
      description: "",
      quantity: 1,
      gold: 12,
      dhWeaponId: null,
      dhArmorId: null,
      dhLootId: 4,
    });
    expect(lootFields(draft, false, "silver")).toMatchObject({
      value: 5,
      magicItemId: null,
      treasureId: null,
    });
  });
});
