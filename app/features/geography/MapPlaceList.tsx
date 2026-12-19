"use client";

import { ListIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "next-intl";

import { filterMapPlaces } from "./mapPlaceFilter";
import MapPlaceRows, { type MapPlaceListItem } from "./MapPlaceRows";
import UnplacedPlaceTitles from "./UnplacedPlaceTitles";

export type { MapPlaceListItem };

interface MapPlaceListProps {
  places: MapPlaceListItem[];
  /** Titles of the pool's places that belong on this map (DM only). */
  unplaced: string[];
  selectedKey: string | null;
  onChoose: (key: string) => void;
}

/**
 * The places of the map in view beside it (SPEC-038 §5.6): a filter box,
 * the positioned places, and the ones still waiting in the pool. Choosing
 * one is the caller's (`WorldMap` centres the map and opens its popover).
 * From `lg` it is a column beside the map; below, a button on the map
 * opens it over the map.
 */
export default function MapPlaceList({
  places,
  unplaced,
  selectedKey,
  onChoose,
}: MapPlaceListProps) {
  const t = useTranslations("geography.placeList");
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const { shown, shownUnplaced } = filterMapPlaces(places, unplaced, query);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="absolute top-4 right-4 z-1000 flex items-center gap-2 rounded-lg border border-rule bg-surface-raised px-3 py-2 text-sm font-medium text-ink hover:bg-surface-alt lg:hidden"
      >
        <ListIcon aria-hidden="true" className="size-5" />
        {t("open", { count: places.length })}
      </button>
      <aside
        aria-label={t("title")}
        data-testid="map-place-list"
        className={`${isOpen ? "absolute inset-y-0 right-0 z-1001 flex shadow-lg" : "hidden"} w-72 min-h-0 flex-col border-l border-rule bg-surface-raised lg:static lg:z-auto lg:flex lg:shadow-none`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-rule px-4 py-3">
          <h2 className="font-display text-lg font-semibold">{t("title")}</h2>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label={t("close")}
            className="grid size-9 place-items-center rounded-md text-ink hover:bg-surface-alt lg:hidden"
          >
            <XIcon aria-hidden="true" className="size-5" />
          </button>
        </div>
        <div className="px-4 py-3">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label={t("filter")}
            placeholder={t("filter")}
            className="w-full rounded-md border border-rule-strong bg-surface px-3 py-2 text-base text-ink placeholder:text-ink-muted"
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          <MapPlaceRows
            shown={shown}
            hasPlaces={places.length > 0}
            selectedKey={selectedKey}
            onChoose={(key) => {
              onChoose(key);
              setIsOpen(false);
            }}
          />
          <UnplacedPlaceTitles titles={shownUnplaced} />
        </div>
      </aside>
    </>
  );
}
