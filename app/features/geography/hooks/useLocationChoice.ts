"use client";

import { useEffect, useState } from "react";

import fetchZones from "@/app/lib/data/maps/fetchZones";
import fetchZoneLandmarks from "@/app/lib/data/maps/fetchZoneLandmarks";
import fieldError from "@/app/lib/data/validation/fieldError";
import type FieldErrors from "@/app/lib/definitions/types/FieldErrors";
import type ZoneOption from "@/app/lib/definitions/interfaces/maps/ZoneOption";
import type { PickerPlace } from "@/app/lib/definitions/interfaces/maps/PickerPlace";

/**
 * The location picker's two-step choice (SPEC-008 T4): a zone, then an
 * optional landmark scoped to it. Changing the zone clears the landmark.
 * The zone list loads once per mount, i.e. once per open.
 */
export function useLocationChoice(
  currentZoneId: number | null,
  currentPoiId: number | null
) {
  const [zones, setZones] = useState<ZoneOption[]>([]);
  const [landmarks, setLandmarks] = useState<ZoneOption[]>([]);
  const [zoneId, setZoneId] = useState<number | null>(currentZoneId);
  const [poiId, setPoiId] = useState<number | null>(currentPoiId);
  const [errors, setErrors] = useState<FieldErrors>({});

  const loadZones = () => {
    fetchZones()
      .then(setZones)
      .catch(() => setErrors({ zoneId: [fieldError("noZonesAvailable")] }));
  };
  const loadLandmarks = (id: number) => {
    fetchZoneLandmarks(id)
      .then(setLandmarks)
      .catch(() => setLandmarks([]));
  };

  useEffect(loadZones, []);
  useEffect(() => {
    // A null zone hides the landmark select, so stale landmarks never show.
    if (zoneId !== null) loadLandmarks(zoneId);
  }, [zoneId]);

  const chooseZone = (id: number | null) => {
    setZoneId(id);
    setPoiId(null);
  };

  /**
   * SPEC-026 §5.3: a place just created becomes the selection. A landmark
   * is chosen within its parent zone, whose list is re-read even when it
   * was already selected; a zone re-reads the zone list.
   */
  const chooseCreated = (place: PickerPlace) => {
    if (place.kind === "poi") {
      setZoneId(place.parentId);
      setPoiId(place.id);
      loadLandmarks(place.parentId);
      return;
    }
    loadZones();
    chooseZone(place.id);
  };

  return {
    zones,
    landmarks,
    zoneId,
    poiId,
    errors,
    setErrors,
    chooseZone,
    choosePoi: setPoiId,
    chooseCreated,
  };
}
