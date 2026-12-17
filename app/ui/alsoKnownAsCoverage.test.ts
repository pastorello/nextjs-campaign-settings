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
const UI_ROOT = __dirname; // app/ui

const VIEWS: Partial<Record<PageType, string[]>> = {
  [PageType.Spell]: ["spells/SpellCard.tsx"],
  [PageType.MagicItem]: ["magicitems/MagicItemCard.tsx"],
  [PageType.Npc]: ["npc/NpcCard.tsx"],
  [PageType.Deity]: ["deities/DeityCard.tsx"],
  [PageType.Faction]: ["factions/FactionCard.tsx"],
  [PageType.DhDomain]: ["dhDomains/DhDomainHeader.tsx"],
  [PageType.DhDomainCard]: ["dhDomainCards/DhDomainCardView.tsx"],
  [PageType.DhClass]: ["dhClasses/DhClassPageView.tsx"],
  [PageType.DhSubclass]: ["dhClasses/DhSubclassOnClassPage.tsx"],
  [PageType.DhAncestry]: ["dhAncestries/DhAncestryCardView.tsx"],
  [PageType.DhCommunity]: ["dhCommunities/DhCommunityCardView.tsx"],
  [PageType.DhAdversary]: ["dhAdversaries/DhAdversaryStatBlock.tsx"],
  [PageType.DhEnvironment]: ["dhEnvironments/DhEnvironmentStatBlock.tsx"],
  [PageType.DhWeapon]: ["dhWeapons/DhWeaponCard.tsx"],
  [PageType.DhArmor]: ["dhArmor/DhArmorCard.tsx"],
  [PageType.DhLoot]: ["dhLoot/DhLootCard.tsx"],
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
        const source = readFileSync(join(UI_ROOT, file), "utf8");
        expect(source, file).toMatch(/aliases=\{[\w.]+\.searchAliases\}/);
      }
    }
  );
});
