import {
  AcademicCapIcon,
  BoltIcon,
  BookOpenIcon,
  BuildingLibraryIcon,
  FireIcon,
  FlagIcon,
  GiftIcon,
  GlobeEuropeAfricaIcon,
  HomeModernIcon,
  MapIcon,
  RectangleStackIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TrophyIcon,
  UserGroupIcon,
  UserIcon,
} from "@heroicons/react/24/outline";

import type { SearchDomain } from "@/app/lib/data/search/searchAllDomains";

/**
 * The icon a search result carries for its domain (SPEC-038 T3). The world's
 * six reuse the overview cards' icons (`dashboard/cards.tsx`), so a spell
 * looks the same on both pages.
 */
const SEARCH_DOMAIN_ICONS: Record<SearchDomain, typeof MapIcon> = {
  spells: BookOpenIcon,
  magicItems: TrophyIcon,
  npc: UserGroupIcon,
  deities: BuildingLibraryIcon,
  factions: FlagIcon,
  places: MapIcon,
  dhDomains: SparklesIcon,
  dhDomainCards: RectangleStackIcon,
  dhClasses: AcademicCapIcon,
  dhSubclasses: AcademicCapIcon,
  dhAncestries: UserIcon,
  dhCommunities: HomeModernIcon,
  dhAdversaries: FireIcon,
  dhEnvironments: GlobeEuropeAfricaIcon,
  dhWeapons: BoltIcon,
  dhArmor: ShieldCheckIcon,
  dhLoot: GiftIcon,
};

export default SEARCH_DOMAIN_ICONS;
