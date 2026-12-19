"use client";

import { useCallback, useMemo } from "react";
import { useTranslations } from "next-intl";
import type { MapPlaceListItem } from "@/app/features/geography/MapPlaceList";
import { useLeafletMap } from "@/app/modules/maps/hooks/useLeafletMap";
import type { NavigableChild } from "@/app/modules/maps/hooks/useNavigableChildren";
import { getCategoryById } from "@/app/modules/maps/constants/poi-categories";
import {
  landmarkMapKey,
  placeMapKey,
} from "@/app/modules/maps/lib/utils/selectedLayer";
import type { POI } from "@/app/modules/maps/types/poi";
import { splitSearchAliases } from "@/app/lib/utils/validators/searchAliasesValidator";

/**
 * SPEC-038 T6 — the side list of this map's places and landmarks, by title.
 * Choosing one centres the map on it, keeping the zoom, and opens its
 * popover through the same handlers a marker click calls, so the selection
 * stays one.
 */
export function useMapPlaceList({
  places,
  pois,
  openPlace,
  openPOI,
}: {
  places: NavigableChild[];
  pois: POI[];
  openPlace: (place: NavigableChild) => void;
  openPOI: (poi: POI) => void;
}) {
  const tRoot = useTranslations();
  const t = useTranslations("geography.placeList");
  const leafletMap = useLeafletMap();

  const items = useMemo<MapPlaceListItem[]>(
    () =>
      [
        ...places.map((child) => ({
          key: placeMapKey(child.id),
          title: child.title,
          kindLabel: t(child.footprint ? "area" : "place"),
          aliases: splitSearchAliases(child.searchAliases ?? ""),
        })),
        ...pois.map((poi) => {
          const category = getCategoryById(poi.category);
          return {
            key: landmarkMapKey(poi.id),
            title: poi.title,
            kindLabel: category ? tRoot(category.labelKey) : t("place"),
          };
        }),
      ].sort((a, b) => a.title.localeCompare(b.title)),
    [places, pois, t, tRoot]
  );

  const choose = useCallback(
    (key: string) => {
      const child = places.find((place) => placeMapKey(place.id) === key);
      if (child) {
        leafletMap?.panTo([child.lat, child.lng]);
        openPlace(child);
        return;
      }
      const poi = pois.find((landmark) => landmarkMapKey(landmark.id) === key);
      if (poi) {
        leafletMap?.panTo([poi.lat, poi.lng]);
        openPOI(poi);
      }
    },
    [places, pois, leafletMap, openPlace, openPOI]
  );

  return { items, choose };
}
