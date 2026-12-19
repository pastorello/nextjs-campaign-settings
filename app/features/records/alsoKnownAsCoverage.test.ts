import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";

import { hasSearchAliases } from "@/app/lib/config/pagesConfig";
import PageType from "@/app/lib/definitions/types/PageType";

/**
 * SPEC-041 T5 — every domain whose form has "Altri nomi" shows them on its
 * record views as "Noto anche come: …". The frames (`LibraryRow`,
 * `StatBlockView`, `HeritageCardView`) and `AlsoKnownAs` itself are render-
 * tested; this is a source scan that each domain's view hands its record's
 * `searchAliases` to one of them, so a view that drops the prop — or a
 * seventeenth domain given the field without a view — fails here first.
 */
const ROOT = join(__dirname, "../../..");

const VIEWS: Partial<Record<PageType, string[]>> = {
  [PageType.Spell]: ["app/features/spells/SpellCard.tsx"],
  [PageType.MagicItem]: ["app/features/magic-items/MagicItemCard.tsx"],
  [PageType.Npc]: ["app/features/npc/NpcCard.tsx"],
  [PageType.Deity]: ["app/features/deities/DeityCard.tsx"],
  [PageType.Faction]: ["app/features/factions/FactionCard.tsx"],
  [PageType.DhDomain]: ["app/features/daggerheart/domains/DhDomainHeader.tsx"],
  [PageType.DhDomainCard]: [
    "app/features/daggerheart/domain-cards/DhDomainCardView.tsx",
  ],
  [PageType.DhClass]: ["app/features/daggerheart/classes/DhClassPageView.tsx"],
  [PageType.DhSubclass]: [
    "app/features/daggerheart/classes/DhSubclassOnClassPage.tsx",
  ],
  [PageType.DhAncestry]: [
    "app/features/daggerheart/ancestries/DhAncestryCardView.tsx",
  ],
  [PageType.DhCommunity]: [
    "app/features/daggerheart/communities/DhCommunityCardView.tsx",
  ],
  [PageType.DhAdversary]: [
    "app/features/daggerheart/adversaries/DhAdversaryStatBlock.tsx",
  ],
  [PageType.DhEnvironment]: [
    "app/features/daggerheart/environments/DhEnvironmentStatBlock.tsx",
  ],
  [PageType.DhWeapon]: ["app/features/daggerheart/weapons/DhWeaponCard.tsx"],
  [PageType.DhArmor]: ["app/features/daggerheart/armor/DhArmorCard.tsx"],
  [PageType.DhLoot]: ["app/features/daggerheart/loot/DhLootCard.tsx"],
};

describe("'Noto anche come' on every aliased domain's views (SPEC-041 T5)", () => {
  const aliased = Object.values(PageType).filter(hasSearchAliases);

  it("covers exactly the domains whose form has the field", () => {
    expect(aliased).toHaveLength(16);
    expect(Object.keys(VIEWS).sort()).toEqual([...aliased].sort());
  });

  it.each(Object.entries(VIEWS))(
    "%s hands its record's searchAliases to the view",
    (_page, files) => {
      for (const file of files ?? []) {
        const source = readFileSync(join(ROOT, file), "utf8");
        expect(source, file).toMatch(/aliases=\{[\w.]+\.searchAliases\}/);
      }
    }
  );
});
