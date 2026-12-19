"use client";

import { useTranslations } from "next-intl";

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

interface MapPlaceRowsProps {
  shown: MapPlaceListItem[];
  /** Whether the map has any place at all, filtered out or not. */
  hasPlaces: boolean;
  selectedKey: string | null;
  onChoose: (key: string) => void;
}

/** The side list's positioned places, or why there are none. */
export default function MapPlaceRows({
  shown,
  hasPlaces,
  selectedKey,
  onChoose,
}: MapPlaceRowsProps) {
  const t = useTranslations("geography.placeList");
  if (shown.length === 0) {
    return (
      <p className="px-2 text-sm text-ink-muted">
        {t(hasPlaces ? "noMatches" : "empty")}
      </p>
    );
  }
  return (
    <ul>
      {shown.map((place) => (
        <li key={place.key}>
          <button
            type="button"
            aria-current={place.key === selectedKey ? "true" : undefined}
            onClick={() => onChoose(place.key)}
            className="flex w-full items-baseline justify-between gap-2 rounded-md p-2 text-left hover:bg-surface-alt aria-current:bg-surface-alt aria-current:font-semibold"
          >
            <span className="min-w-0 truncate text-ink">{place.title}</span>
            <span className="shrink-0 text-sm text-ink-muted">
              {place.kindLabel}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
