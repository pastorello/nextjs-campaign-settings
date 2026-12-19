import {
  BookOpenIcon,
  EarthIcon,
  FlagIcon,
  FlameIcon,
  GiftIcon,
  GraduationCapIcon,
  HouseIcon,
  LandmarkIcon,
  LayersIcon,
  MapIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TrophyIcon,
  UserIcon,
  UsersIcon,
  ZapIcon,
} from "lucide-react";

import type { SearchDomain } from "@/app/lib/data/search/searchAllDomains";

/**
 * The icon a search result carries for its domain (SPEC-038 T3). The world's
 * six reuse the overview cards' icons (`dashboard/cards.tsx`), so a spell
 * looks the same on both pages.
 */
const SEARCH_DOMAIN_ICONS: Record<SearchDomain, typeof MapIcon> = {
  spells: BookOpenIcon,
  magicItems: TrophyIcon,
  npc: UsersIcon,
  deities: LandmarkIcon,
  factions: FlagIcon,
  places: MapIcon,
  dhDomains: SparklesIcon,
  dhDomainCards: LayersIcon,
  dhClasses: GraduationCapIcon,
  dhSubclasses: GraduationCapIcon,
  dhAncestries: UserIcon,
  dhCommunities: HouseIcon,
  dhAdversaries: FlameIcon,
  dhEnvironments: EarthIcon,
  dhWeapons: ZapIcon,
  dhArmor: ShieldCheckIcon,
  dhLoot: GiftIcon,
};

export default SEARCH_DOMAIN_ICONS;
