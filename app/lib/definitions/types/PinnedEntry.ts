import type PageType from "@/app/lib/definitions/types/PageType";
import type Spell from "@/app/lib/definitions/interfaces/spells/Spell";
import type MagicItem from "@/app/lib/definitions/interfaces/magicitem/MagicItem";
import type NpcItem from "@/app/lib/definitions/interfaces/npc/NpcItem";
import type Deity from "@/app/lib/definitions/interfaces/deities/Deity";
import type Faction from "@/app/lib/definitions/interfaces/faction/Faction";
import type DhDomainCard from "@/app/lib/definitions/interfaces/daggerheart/DhDomainCard";
import type DhWeapon from "@/app/lib/definitions/interfaces/daggerheart/DhWeapon";
import type DhArmor from "@/app/lib/definitions/interfaces/daggerheart/DhArmor";
import type DhLoot from "@/app/lib/definitions/interfaces/daggerheart/DhLoot";
import type DhAdversary from "@/app/lib/definitions/interfaces/daggerheart/DhAdversary";
import type DhEnvironment from "@/app/lib/definitions/interfaces/daggerheart/DhEnvironment";
import type DhCommunityLink from "@/app/lib/definitions/interfaces/daggerheart/DhCommunityLink";
import type DerivedPlacement from "@/app/lib/definitions/interfaces/maps/DerivedPlacement";
import type OptionBundle from "@/app/lib/definitions/types/OptionBundle";
import type { RosterMember } from "@/app/lib/data/faction/fetchFactionRosters";

/**
 * One row of the quick-reference panel (SPEC-040 §5.3): a pin, with its
 * record read through the domain's own list reader and whatever that
 * domain's row needs beside it on its list page (an NPC's place, a faction's
 * roster). Discriminated on `domain`, so the panel draws each with its
 * domain's own row, typed.
 */
type PinnedEntry = {
  /** The pin's id, which the reorder action takes. */
  pinId: string;
} & (
  | { domain: PageType.Spell; item: Spell }
  | { domain: PageType.MagicItem; item: MagicItem }
  | {
      domain: PageType.Npc;
      item: NpcItem;
      placement?: DerivedPlacement | undefined;
      optionBundle: OptionBundle;
    }
  | {
      domain: PageType.Deity;
      item: Deity;
      placement?: DerivedPlacement | undefined;
    }
  | {
      domain: PageType.Faction;
      item: Faction;
      roster: RosterMember[];
      /** Set only under a system that has communities (SPEC-027 §5.6). */
      communities?: DhCommunityLink[] | undefined;
    }
  | { domain: PageType.DhDomainCard; item: DhDomainCard }
  | { domain: PageType.DhWeapon; item: DhWeapon }
  | { domain: PageType.DhArmor; item: DhArmor }
  | { domain: PageType.DhLoot; item: DhLoot }
  | { domain: PageType.DhAdversary; item: DhAdversary }
  | { domain: PageType.DhEnvironment; item: DhEnvironment }
);

export default PinnedEntry;
