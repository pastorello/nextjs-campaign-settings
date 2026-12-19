import { createElement } from "react";

import PageType from "@/app/lib/definitions/types/PageType";
import richTextValuesOf from "@/app/lib/utils/richText/richTextValuesOf";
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
import type { LibraryLoader } from "./librarySection";

type DhPage =
  | PageType.DhDomain
  | PageType.DhDomainCard
  | PageType.DhClass
  | PageType.DhSubclass
  | PageType.DhAncestry
  | PageType.DhCommunity
  | PageType.DhAdversary
  | PageType.DhEnvironment
  | PageType.DhWeapon
  | PageType.DhArmor
  | PageType.DhLoot;

/** The Daggerheart catalogues' public libraries. */
export const DAGGERHEART_LIBRARIES: Record<DhPage, LibraryLoader> = {
  [PageType.DhDomain]: async (searchParams) => {
    const items = await fetchFilteredDhDomains(searchParams);
    return {
      library: createElement(DhDomainLibrary, { items }),
      linkValues: richTextValuesOf(PageType.DhDomain, items),
    };
  },
  [PageType.DhDomainCard]: async (searchParams) => {
    const items = await fetchFilteredDhDomainCards(searchParams);
    return {
      library: createElement(DhDomainCardLibrary, { items }),
      linkValues: richTextValuesOf(PageType.DhDomainCard, items),
      mentions: { domain: "dhDomainCards", items },
    };
  },
  [PageType.DhClass]: async (searchParams) => {
    const items = await fetchFilteredDhClasses(searchParams);
    return {
      library: createElement(DhClassLibrary, {
        items,
        optionBundle: { dhDomain: await fetchFieldOptions("dhDomain") },
      }),
      linkValues: richTextValuesOf(PageType.DhClass, items),
    };
  },
  // No public list: a subclass is shown on its class's page (SPEC-021 T6).
  [PageType.DhSubclass]: () => Promise.resolve(null),
  [PageType.DhAncestry]: async (searchParams) => {
    const items = await fetchFilteredDhAncestries(searchParams);
    return {
      library: createElement(DhAncestryLibrary, { items }),
      linkValues: richTextValuesOf(PageType.DhAncestry, items),
      mentions: { domain: "dhAncestries", items },
    };
  },
  [PageType.DhCommunity]: async (searchParams) => {
    const items = await fetchFilteredDhCommunities(searchParams);
    return {
      library: createElement(DhCommunityLibrary, { items }),
      linkValues: richTextValuesOf(PageType.DhCommunity, items),
      mentions: { domain: "dhCommunities", items },
    };
  },
  // The features' texts are rows, not fields: their links resolve in the
  // same batch as the fields'.
  [PageType.DhAdversary]: async (searchParams) => {
    const items = await fetchFilteredDhAdversaries(searchParams);
    return {
      library: createElement(DhAdversaryLibrary, { items }),
      linkValues: [
        ...richTextValuesOf(PageType.DhAdversary, items),
        ...items.flatMap((item) =>
          (item.features ?? []).map((feature) => feature.text)
        ),
      ],
      mentions: { domain: "dhAdversaries", items },
    };
  },
  [PageType.DhEnvironment]: async (searchParams) => {
    const items = await fetchFilteredDhEnvironments(searchParams);
    return {
      library: createElement(DhEnvironmentLibrary, { items }),
      linkValues: [
        ...richTextValuesOf(PageType.DhEnvironment, items),
        ...items.flatMap((item) =>
          (item.features ?? []).flatMap((feature) => [
            feature.text,
            feature.questions,
          ])
        ),
      ],
      mentions: { domain: "dhEnvironments", items },
    };
  },
  [PageType.DhWeapon]: async (searchParams) => {
    const items = await fetchFilteredDhWeapons(searchParams);
    return {
      library: createElement(DhWeaponLibrary, { items }),
      linkValues: richTextValuesOf(PageType.DhWeapon, items),
      mentions: { domain: "dhWeapons", items },
    };
  },
  [PageType.DhArmor]: async (searchParams) => {
    const items = await fetchFilteredDhArmor(searchParams);
    return {
      library: createElement(DhArmorLibrary, { items }),
      linkValues: richTextValuesOf(PageType.DhArmor, items),
      mentions: { domain: "dhArmor", items },
    };
  },
  [PageType.DhLoot]: async (searchParams) => {
    const items = await fetchFilteredDhLoot(searchParams);
    return {
      library: createElement(DhLootLibrary, { items }),
      linkValues: richTextValuesOf(PageType.DhLoot, items),
      mentions: { domain: "dhLoot", items },
    };
  },
};
