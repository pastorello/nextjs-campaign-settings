"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ListBulletIcon, XMarkIcon } from "@heroicons/react/24/outline";

/** One place on the map in view, as the side list shows it. */
export interface MapPlaceListItem {
  /** The map layer's key (`selectedLayer.ts`), unique across both tables. */
  key: string;
  title: string;
  /** What kind of place it is: "Area", "Luogo" or a landmark's category. */
  kindLabel: string;
  /**
   * A place's other names (SPEC-043), matched by the filter like the title
   * but never shown. Absent for a landmark, which has none.
   */
  aliases?: string[] | undefined;
}

/**
 * The places of the map in view beside it (SPEC-038 §5.6): a filter box,
 * the positioned places, and the ones still waiting in the pool. Choosing
 * one is the caller's (`WorldMap` centres the map and opens its popover,
 * through the same selection the markers use). From `lg` it is a column
 * beside the map; below, a button on the map opens it over the map.
 */
export default function MapPlaceList({
  places,
  unplaced,
  selectedKey,
  onChoose,
}: {
  places: MapPlaceListItem[];
  /** Titles of the pool's places that belong on this map (DM only). */
  unplaced: string[];
  selectedKey: string | null;
  onChoose: (key: string) => void;
}) {
  const t = useTranslations("geography.placeList");
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  // The same match as the context menu's pool filter; a positioned place
  // also matches by any one of its other names (SPEC-043 §5.3).
  const needle = query.trim().toLowerCase();
  const matches = (title: string) =>
    needle === "" || title.toLowerCase().includes(needle);
  const shown = places.filter(
    (place) =>
      matches(place.title) ||
      (needle !== "" && (place.aliases ?? []).some(matches))
  );
  const shownUnplaced = unplaced.filter(matches);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="absolute top-4 right-4 z-[1000] flex items-center gap-2 rounded-lg border border-rule bg-surface-raised px-3 py-2 text-sm font-medium text-ink hover:bg-surface-alt lg:hidden"
      >
        <ListBulletIcon aria-hidden="true" className="size-5" />
        {t("open", { count: places.length })}
      </button>
      <aside
        aria-label={t("title")}
        data-testid="map-place-list"
        className={`${isOpen ? "absolute inset-y-0 right-0 z-[1001] flex shadow-lg" : "hidden"} w-72 min-h-0 flex-col border-l border-rule bg-surface-raised lg:static lg:z-auto lg:flex lg:shadow-none`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-rule px-4 py-3">
          <h2 className="font-display text-lg font-semibold">{t("title")}</h2>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label={t("close")}
            className="grid size-9 place-items-center rounded-md text-ink hover:bg-surface-alt lg:hidden"
          >
            <XMarkIcon aria-hidden="true" className="size-5" />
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
          {places.length === 0 ? (
            <p className="px-2 text-sm text-ink-muted">{t("empty")}</p>
          ) : shown.length === 0 ? (
            <p className="px-2 text-sm text-ink-muted">{t("noMatches")}</p>
          ) : (
            <ul>
              {shown.map((place) => (
                <li key={place.key}>
                  <button
                    type="button"
                    aria-current={
                      place.key === selectedKey ? "true" : undefined
                    }
                    onClick={() => {
                      onChoose(place.key);
                      setIsOpen(false);
                    }}
                    className="flex w-full items-baseline justify-between gap-2 rounded-md px-2 py-2 text-left hover:bg-surface-alt aria-[current=true]:bg-surface-alt aria-[current=true]:font-semibold"
                  >
                    <span className="min-w-0 truncate text-ink">
                      {place.title}
                    </span>
                    <span className="shrink-0 text-sm text-ink-muted">
                      {place.kindLabel}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {shownUnplaced.length > 0 && (
            <section
              aria-labelledby="map-place-list-unplaced"
              className="mt-4 border-t border-rule px-2 pt-3"
            >
              <h3
                id="map-place-list-unplaced"
                className="font-display text-base font-semibold"
              >
                {t("unplaced")}
              </h3>
              <p className="mb-2 text-sm text-ink-muted">{t("unplacedHint")}</p>
              <ul className="text-ink-muted">
                {shownUnplaced.map((title, index) => (
                  <li key={`${index}-${title}`} className="py-1">
                    {title}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </aside>
    </>
  );
}
