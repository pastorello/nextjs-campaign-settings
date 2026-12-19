import { ReactNode } from "react";

import PageType from "@/app/lib/definitions/types/PageType";
import { SearchParamsInput } from "@/app/lib/data/validateParams";

import { fetchFilteredDeities } from "@/app/lib/data/deities/fetchFilteredDeities";
import { fetchFilteredMagicItems } from "@/app/lib/data/magicitems/fetchFilteredMagicItems";
import { fetchFilteredNpc } from "@/app/lib/data/npc/fetchFilteredNpc";
import { fetchFilteredSpells } from "@/app/lib/data/spells/fetchFilteredSpells";
import { fetchFilteredFactions } from "@/app/lib/data/faction/fetchFilteredFactions";
import fetchFactionRosters from "@/app/lib/data/faction/fetchFactionRosters";
import fetchFactionCommunities from "@/app/lib/data/dhCommunities/fetchFactionCommunities";
import isPageInSystem from "@/app/lib/config/isPageInSystem";
import { fetchFilteredTreasures } from "@/app/lib/data/treasure/fetchFilteredTreasures";
import { fetchFilteredDhDomains } from "@/app/lib/data/dhDomains/fetchFilteredDhDomains";
import { fetchFilteredDhDomainCards } from "@/app/lib/data/dhDomainCards/fetchFilteredDhDomainCards";
import { fetchFilteredDhClasses } from "@/app/lib/data/dhClasses/fetchFilteredDhClasses";
import { fetchFilteredDhAncestries } from "@/app/lib/data/dhAncestries/fetchFilteredDhAncestries";
import { fetchFilteredDhCommunities } from "@/app/lib/data/dhCommunities/fetchFilteredDhCommunities";
import { fetchFilteredDhAdversaries } from "@/app/lib/data/dhAdversaries/fetchFilteredDhAdversaries";
import { fetchFilteredDhEnvironments } from "@/app/lib/data/dhEnvironments/fetchFilteredDhEnvironments";
import { fetchFilteredDhWeapons } from "@/app/lib/data/dhWeapons/fetchFilteredDhWeapons";
import { fetchFilteredDhArmor } from "@/app/lib/data/dhArmor/fetchFilteredDhArmor";
import { fetchFilteredDhLoot } from "@/app/lib/data/dhLoot/fetchFilteredDhLoot";
import fetchFieldOptions from "@/app/lib/data/options/fetchFieldOptions";

import fetchDerivedAncestry from "@/app/lib/data/maps/fetchDerivedAncestry";
import { toDerivedPlacements } from "@/app/modules/maps/lib/utils/deriveEntityAncestry";
import type { LinkableEntityType } from "@/app/modules/maps/types/poi";

import DeityLibrary from "@/app/features/deities/DeityLibrary";
import MagicItemLibrary from "@/app/features/magic-items/MagicItemLibrary";
import NpcLibrary from "@/app/features/npc/NpcLibrary";
import SpellLibrary from "@/app/features/spells/SpellLibrary";
import FactionLibrary from "@/app/features/factions/FactionLibrary";
import TreasureLibrary from "@/app/features/treasures/TreasureLibrary";
import DhDomainLibrary from "@/app/features/daggerheart/domains/DhDomainLibrary";
import DhDomainCardLibrary from "@/app/features/daggerheart/domain-cards/DhDomainCardLibrary";
import DhClassLibrary from "@/app/features/daggerheart/classes/DhClassLibrary";
import DhAncestryLibrary from "@/app/features/daggerheart/ancestries/DhAncestryLibrary";
import DhCommunityLibrary from "@/app/features/daggerheart/communities/DhCommunityLibrary";
import DhAdversaryLibrary from "@/app/features/daggerheart/adversaries/DhAdversaryLibrary";
import DhEnvironmentLibrary from "@/app/features/daggerheart/environments/DhEnvironmentLibrary";
import DhWeaponLibrary from "@/app/features/daggerheart/weapons/DhWeaponLibrary";
import DhArmorLibrary from "@/app/features/daggerheart/armor/DhArmorLibrary";
import DhLootLibrary from "@/app/features/daggerheart/loot/DhLootLibrary";
import ResolvedRecordLinks from "@/app/features/richText/ResolvedRecordLinks";
import richTextValuesOf from "@/app/lib/utils/richText/richTextValuesOf";
import ResolvedSessionMentions from "@/app/features/sessionMentions/ResolvedSessionMentions";
import type RecordLinkDomain from "@/app/lib/definitions/types/RecordLinkDomain";
import ResolvedPins from "@/app/features/pins/ResolvedPins";

/**
 * Where each record sits in the world tree (SPEC-004 T5a), resolved here
 * because the libraries below are client components and cannot await.
 * Reduced to plain strings before it crosses that boundary — see
 * `toDerivedPlacements`.
 */
const placementsFor = async (linkedType: LinkableEntityType) =>
  toDerivedPlacements(await fetchDerivedAncestry(linkedType));

interface EntityLibraryProps {
  pageType: PageType;
  /** The route's game system: record links resolve within it (SPEC-019). */
  system: string;
  searchParams?: SearchParamsInput | undefined;
}

/**
 * Fetches a domain's rows and hands them to its card library (TD-30).
 *
 * **This exists so the `<Suspense>` around it can actually trigger.** The four
 * public list pages used to await the query themselves and then wrap the
 * resolved array in a boundary — nothing inside suspended, so the fallback was
 * unreachable and the page simply blocked until every row was ready. With a
 * 361-spell library that is the whole page waiting on the whole table.
 *
 * The libraries are client components (they own the filter controls), so they
 * cannot await anything themselves. This is the server half: it suspends on
 * the query, and the client half renders once the rows land — the same split
 * `EntityList` already uses on the admin side.
 */
export default async function EntityLibrary(props: EntityLibraryProps) {
  // A DM's list of a pinnable domain draws a pin toggle on every row
  // (SPEC-040 T3); `ResolvedPins` decides, and mounts nothing otherwise.
  return (
    <ResolvedPins domain={props.pageType} system={props.system}>
      {await libraryOf(props)}
    </ResolvedPins>
  );
}

async function libraryOf(props: EntityLibraryProps) {
  // The fetch happens inside each branch rather than once above it: the four
  // functions return four different domain types, and a single call site would
  // have to widen them to `ListItem[]` and cast back. This way every branch is
  // exactly typed and there is no assertion anywhere in the file.
  const searchParams = props.searchParams ?? {};
  const { pageType, system } = props;

  // The cards render formatted descriptions: their record links resolve in
  // one batch over the rows shown (SPEC-019 T5).
  const withRecordLinks = (items: readonly object[], library: ReactNode) => (
    <ResolvedRecordLinks
      values={richTextValuesOf(pageType, items)}
      system={system}
    >
      {library}
    </ResolvedRecordLinks>
  );

  // Each row's "Citato nelle sessioni" (SPEC-039 T4): the diary entries
  // linking to the rows shown, in one read.
  const withMentions = (
    domain: RecordLinkDomain,
    items: readonly { id: number }[],
    library: ReactNode
  ) => (
    <ResolvedSessionMentions
      records={items.map(({ id }) => ({ domain, id }))}
      system={system}
    >
      {library}
    </ResolvedSessionMentions>
  );

  switch (pageType) {
    case PageType.Spell: {
      const items = await fetchFilteredSpells(searchParams);
      return withMentions(
        "spells",
        items,
        withRecordLinks(items, <SpellLibrary items={items} />)
      );
    }
    case PageType.Npc: {
      const items = await fetchFilteredNpc(searchParams);
      return withMentions(
        "npc",
        items,
        withRecordLinks(
          items,
          <NpcLibrary
            items={items}
            placements={await placementsFor("npc")}
            optionBundle={{ faction: await fetchFieldOptions("faction") }}
          />
        )
      );
    }
    case PageType.Deity: {
      const items = await fetchFilteredDeities(searchParams);
      return withMentions(
        "deities",
        items,
        <DeityLibrary items={items} placements={await placementsFor("deity")} />
      );
    }
    case PageType.MagicItem: {
      const items = await fetchFilteredMagicItems(searchParams);
      return withMentions(
        "magicItems",
        items,
        withRecordLinks(items, <MagicItemLibrary items={items} />)
      );
    }
    case PageType.Faction: {
      const items = await fetchFilteredFactions(searchParams);
      return withMentions(
        "factions",
        items,
        withRecordLinks(
          items,
          <FactionLibrary
            items={items}
            rosters={await fetchFactionRosters()}
            // SPEC-027 §5.6: a faction's communities, under a system that
            // has them.
            {...(isPageInSystem(PageType.DhCommunity, system) && {
              communities: await fetchFactionCommunities(),
            })}
          />
        )
      );
    }
    case PageType.Treasure: {
      const items = await fetchFilteredTreasures(searchParams);
      return withRecordLinks(items, <TreasureLibrary items={items} />);
    }
    case PageType.DhDomain: {
      const items = await fetchFilteredDhDomains(searchParams);
      return withRecordLinks(items, <DhDomainLibrary items={items} />);
    }
    case PageType.DhDomainCard: {
      const items = await fetchFilteredDhDomainCards(searchParams);
      return withMentions(
        "dhDomainCards",
        items,
        withRecordLinks(items, <DhDomainCardLibrary items={items} />)
      );
    }
    case PageType.DhClass: {
      const items = await fetchFilteredDhClasses(searchParams);
      return withRecordLinks(
        items,
        <DhClassLibrary
          items={items}
          optionBundle={{ dhDomain: await fetchFieldOptions("dhDomain") }}
        />
      );
    }
    // No public list: a subclass is shown on its class's page (SPEC-021 T6).
    case PageType.DhSubclass:
      return null;
    case PageType.DhAncestry: {
      const items = await fetchFilteredDhAncestries(searchParams);
      return withMentions(
        "dhAncestries",
        items,
        withRecordLinks(items, <DhAncestryLibrary items={items} />)
      );
    }
    case PageType.DhCommunity: {
      const items = await fetchFilteredDhCommunities(searchParams);
      return withMentions(
        "dhCommunities",
        items,
        withRecordLinks(items, <DhCommunityLibrary items={items} />)
      );
    }
    case PageType.DhAdversary: {
      const items = await fetchFilteredDhAdversaries(searchParams);
      // The features' texts are rows, not fields: their links resolve in
      // the same batch as the fields'.
      return withMentions(
        "dhAdversaries",
        items,
        <ResolvedRecordLinks
          values={[
            ...richTextValuesOf(pageType, items),
            ...items.flatMap((item) =>
              (item.features ?? []).map((feature) => feature.text)
            ),
          ]}
          system={system}
        >
          <DhAdversaryLibrary items={items} />
        </ResolvedRecordLinks>
      );
    }
    case PageType.DhEnvironment: {
      const items = await fetchFilteredDhEnvironments(searchParams);
      return withMentions(
        "dhEnvironments",
        items,
        <ResolvedRecordLinks
          values={[
            ...richTextValuesOf(pageType, items),
            ...items.flatMap((item) =>
              (item.features ?? []).flatMap((feature) => [
                feature.text,
                feature.questions,
              ])
            ),
          ]}
          system={system}
        >
          <DhEnvironmentLibrary items={items} />
        </ResolvedRecordLinks>
      );
    }
    case PageType.DhWeapon: {
      const items = await fetchFilteredDhWeapons(searchParams);
      return withMentions(
        "dhWeapons",
        items,
        withRecordLinks(items, <DhWeaponLibrary items={items} />)
      );
    }
    case PageType.DhArmor: {
      const items = await fetchFilteredDhArmor(searchParams);
      return withMentions(
        "dhArmor",
        items,
        withRecordLinks(items, <DhArmorLibrary items={items} />)
      );
    }
    case PageType.DhLoot: {
      const items = await fetchFilteredDhLoot(searchParams);
      return withMentions(
        "dhLoot",
        items,
        withRecordLinks(items, <DhLootLibrary items={items} />)
      );
    }
  }
}
