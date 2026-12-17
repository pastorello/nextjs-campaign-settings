"use client";

import PageType from "@/app/lib/definitions/types/PageType";
import type PinnedEntry from "@/app/lib/definitions/types/PinnedEntry";

import SpellCard from "../spells/SpellCard";
import MagicItemCard from "../magicitems/MagicItemCard";
import NpcCard from "../npc/NpcCard";
import DeityCard from "../deities/DeityCard";
import FactionCard from "../factions/FactionCard";
import DhDomainCardRow from "../dhDomainCards/DhDomainCardRow";
import DhWeaponRow from "../dhWeapons/DhWeaponRow";
import DhArmorRow from "../dhArmor/DhArmorRow";
import DhLootRow from "../dhLoot/DhLootRow";
import DhAdversaryRow from "../dhAdversaries/DhAdversaryRow";
import DhEnvironmentRow from "../dhEnvironments/DhEnvironmentRow";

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
