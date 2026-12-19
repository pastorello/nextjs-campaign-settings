"use client";

import PageType from "@/app/lib/definitions/types/PageType";
import type PinnedEntry from "@/app/lib/definitions/types/PinnedEntry";

import SpellCard from "@/app/features/spells/SpellCard";
import MagicItemCard from "@/app/features/magic-items/MagicItemCard";
import NpcCard from "@/app/features/npc/NpcCard";
import DeityCard from "@/app/features/deities/DeityCard";
import FactionCard from "@/app/features/factions/FactionCard";
import DhDomainCardRow from "@/app/features/daggerheart/domain-cards/DhDomainCardRow";
import DhWeaponRow from "@/app/features/daggerheart/weapons/DhWeaponRow";
import DhArmorRow from "@/app/features/daggerheart/armor/DhArmorRow";
import DhLootRow from "@/app/features/daggerheart/loot/DhLootRow";
import DhAdversaryRow from "@/app/features/daggerheart/adversaries/DhAdversaryRow";
import DhEnvironmentRow from "@/app/features/daggerheart/environments/DhEnvironmentRow";

/**
 * One pinned record in the quick-reference panel (SPEC-040 §5.3): the very
 * row its list page draws — same name, subtitle, thumbnail, and the same
 * card once expanded — at heading level 3, under the panel's title. Its
 * panel controls come from the `PinsContext` the panel's list provides,
 * where the list page's row draws its pin toggle.
 */
export default function PinnedRow({ entry }: { entry: PinnedEntry }) {
  switch (entry.domain) {
    case PageType.Spell:
      return <SpellCard cardItem={entry.item} />;
    case PageType.MagicItem:
      return <MagicItemCard cardItem={entry.item} />;
    case PageType.Npc:
      return (
        <NpcCard
          cardItem={entry.item}
          placement={entry.placement}
          optionBundle={entry.optionBundle}
        />
      );
    case PageType.Deity:
      return <DeityCard cardItem={entry.item} placement={entry.placement} />;
    case PageType.Faction:
      return (
        <FactionCard
          cardItem={entry.item}
          roster={entry.roster}
          {...(entry.communities && { communities: entry.communities })}
        />
      );
    case PageType.DhDomainCard:
      return <DhDomainCardRow item={entry.item} headingLevel="h3" />;
    case PageType.DhWeapon:
      return <DhWeaponRow item={entry.item} headingLevel="h3" />;
    case PageType.DhArmor:
      return <DhArmorRow item={entry.item} headingLevel="h3" />;
    case PageType.DhLoot:
      return <DhLootRow item={entry.item} headingLevel="h3" />;
    case PageType.DhAdversary:
      return <DhAdversaryRow item={entry.item} headingLevel="h3" />;
    case PageType.DhEnvironment:
      return <DhEnvironmentRow item={entry.item} headingLevel="h3" />;
  }
}
