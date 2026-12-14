import {
  UserGroupIcon,
  BuildingLibraryIcon,
  BookOpenIcon,
  TrophyIcon,
  MapIcon,
  FlagIcon,
} from "@heroicons/react/24/outline";
import { getTranslations } from "next-intl/server";
import { displayFont } from "@/app/ui/fonts";
import { Link } from "@/i18n/navigation";
import { dashboardPath } from "@/i18n/dashboardPath";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import fetchCardData from "@/app/lib/data/fetchCardData";
import isPageInSystem from "@/app/lib/config/isPageInSystem";
import PageType from "@/app/lib/definitions/types/PageType";

type CardType =
  "magicitems" | "npc" | "spells" | "deities" | "places" | "factions";

const iconMap: Record<CardType, typeof TrophyIcon> = {
  magicitems: TrophyIcon,
  npc: UserGroupIcon,
  spells: BookOpenIcon,
  deities: BuildingLibraryIcon,
  places: MapIcon,
  factions: FlagIcon,
};

// Places live under the "geography" route (TD-92) — the domain's list page
// predates this card and was never renamed to match.
const pathMap: Record<CardType, `/${string}`> = {
  magicitems: "/magicitems",
  npc: "/npc",
  spells: "/spells",
  deities: "/deities",
  places: "/geography",
  factions: "/factions",
};

const cardPage: Record<CardType, PageType | null> = {
  magicitems: PageType.MagicItem,
  npc: PageType.Npc,
  spells: PageType.Spell,
  deities: PageType.Deity,
  places: null,
  factions: PageType.Faction,
};

export default async function CardWrapper({ system }: { system: GameSystem }) {
  const t = await getTranslations("common.cards");
  const {
    numberOfmagicItems,
    numberOfNpc,
    numberOfSpells,
    numberOfDeities,
    numberOfPlaces,
    numberOfFactions,
  } = await fetchCardData();

  const cards: { type: CardType; title: string; value: number }[] = [
    { type: "magicitems", title: t("magicItems"), value: numberOfmagicItems },
    { type: "npc", title: t("npc"), value: numberOfNpc },
    { type: "spells", title: t("spells"), value: numberOfSpells },
    { type: "deities", title: t("deities"), value: numberOfDeities },
    { type: "places", title: t("places"), value: numberOfPlaces },
    { type: "factions", title: t("factions"), value: numberOfFactions },
  ];

  return (
    <>
      {cards
        .filter(({ type }) => isCardInSystem(type, system))
        .map(({ type, title, value }) => (
          <Card
            key={type}
            title={title}
            value={value}
            type={type}
            system={system}
          />
        ))}
    </>
  );
}

/**
 * A card links to a list page, so it is shown only where that page exists
 * (ADR-0013 rule 4): the 5e catalogues' counts are not on Daggerheart's
 * overview. Places have no `pagesConfig` page; they are the world, shared.
 */
function isCardInSystem(type: CardType, system: GameSystem): boolean {
  const page = cardPage[type];
  return page === null || isPageInSystem(page, system);
}

export function Card({
  title,
  value,
  type,
  system,
}: {
  title: string;
  value: number | string;
  type: CardType;
  system: GameSystem;
}) {
  const Icon = iconMap[type];

  return (
    <Link
      href={dashboardPath(system, pathMap[type])}
      className="flex flex-col gap-1 rounded-lg border border-rule bg-surface-raised px-4 py-3 text-ink transition-colors hover:border-rule-strong hover:bg-surface-alt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <p className={`${displayFont.className} truncate text-3xl font-bold`}>
        {value}
      </p>
      <div className="flex items-center gap-2">
        {Icon ? (
          <Icon
            aria-hidden="true"
            className="h-4 w-4 flex-none text-ornament"
          />
        ) : null}
        {/* Under the overview's "Il tuo mondo" h2 (SPEC-037 T5). */}
        <h3 className="truncate text-ink-muted">{title}</h3>
      </div>
    </Link>
  );
}
