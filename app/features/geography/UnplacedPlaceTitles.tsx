"use client";

import { useTranslations } from "next-intl";

/**
 * The pool's places that belong on the map in view (DM only). The pool has
 * no page, so they are titles with a hint, not links.
 */
export default function UnplacedPlaceTitles({ titles }: { titles: string[] }) {
  const t = useTranslations("geography.placeList");
  if (titles.length === 0) return null;
  return (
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
        {titles.map((title, index) => (
          <li key={`${index}-${title}`} className="py-1">
            {title}
          </li>
        ))}
      </ul>
    </section>
  );
}
