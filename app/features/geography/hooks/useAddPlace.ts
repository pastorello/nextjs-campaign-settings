"use client";

import { useCallback } from "react";
import { useTranslations } from "next-intl";
import type { AddPlaceInput } from "@/app/modules/maps/components/map/MapPOIPanel";
import createPlace from "@/app/lib/data/maps/createPlace";
import { resolveFirstFieldError } from "@/app/lib/utils/i18n/resolveFieldErrors";

/**
 * Creates a navigable place under the map in view (SPEC-004 M5, T2); a
 * drawn footprint rides along to `createPlace`, which validates it
 * (SPEC-009). A refusal comes back translated (TD-124), so the panel can
 * say why an area was refused — `areaOverlaps`, `areaTooSmall` — rather
 * than "could not save".
 */
export function useAddPlace(parentId: number, onPlacesChanged: () => void) {
  const tRoot = useTranslations();
  return useCallback(
    async (input: AddPlaceInput): Promise<{ ok: boolean; error?: string }> => {
      const result = await createPlace({ ...input, parentId });
      if (result.ok) {
        onPlacesChanged();
        return { ok: true };
      }
      const firstError = resolveFirstFieldError(result.errors ?? {}, tRoot);
      return {
        ok: false,
        ...(firstError !== undefined && { error: firstError }),
      };
    },
    [parentId, tRoot, onPlacesChanged]
  );
}
