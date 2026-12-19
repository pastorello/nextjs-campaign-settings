"use client";

import { useTranslations } from "next-intl";
import {
  MapContextMenu,
  type UnplacedPickerRow,
} from "@/app/modules/maps/components/map/MapContextMenu";
import type { ContextMenuPosition } from "@/app/modules/maps/hooks/useMapContextMenu";

/** The DM's entries of the right-click menu; a player's map has none. */
export interface WorldMapContextMenuEditing {
  onAddPOI: (lat: number, lng: number) => void;
  onAddSubMap: () => void;
  onPositionPlace: (id: string, lat: number, lng: number) => void;
  onAddPlaceNamed: (title: string, lat: number, lng: number) => void;
}

/**
 * The map's right-click menu, with its copy. A player keeps the temporary
 * marker and measuring (TD-86: "for players too"); adding, drawing and
 * positioning places are the DM's (SPEC-022 T7). The unpositioned count is
 * tree-wide (SPEC-007 T2), and says how many of those wait for a parent's
 * map (TD-79).
 */
export default function WorldMapContextMenu({
  isOpen,
  position,
  onClose,
  onAddMarker,
  onStartMeasurement,
  editing,
  isAddPlaceHidden,
  unplacedHere,
  unplacedElsewhere,
  unpositionedCount,
  blockedUnpositionedCount,
}: {
  isOpen: boolean;
  position: ContextMenuPosition | null;
  onClose: () => void;
  onAddMarker: (lat: number, lng: number) => void;
  onStartMeasurement: () => void;
  editing: WorldMapContextMenuEditing | null;
  isAddPlaceHidden: boolean;
  unplacedHere: UnplacedPickerRow[];
  unplacedElsewhere: UnplacedPickerRow[];
  unpositionedCount: number;
  blockedUnpositionedCount: number;
}) {
  const t = useTranslations("geography.contextMenu");
  const tGeography = useTranslations("geography");
  const tDrawArea = useTranslations("geography.drawArea");
  return (
    <MapContextMenu
      isOpen={isOpen}
      position={position}
      onClose={onClose}
      onAddMarker={onAddMarker}
      onStartMeasurement={onStartMeasurement}
      {...(editing ?? {})}
      hideAddPlace={isAddPlaceHidden}
      ariaLabel={t("ariaLabel")}
      addMarkerLabel={t("addMarker.trigger")}
      addMarkerSublabel={t("addMarker.sublabel")}
      measureLabel={t("measure.trigger")}
      measureSublabel={t("measure.sublabel")}
      addPlaceLabel={t("addPlace.trigger")}
      addPlaceSublabel={t("addPlace.sublabel")}
      addSubMapLabel={tDrawArea("trigger")}
      unplacedHere={unplacedHere}
      unplacedElsewhere={unplacedElsewhere}
      positionPlaceHereLabel={t("positionPlace.here")}
      positionPlaceElsewhereLabel={t("positionPlace.elsewhere")}
      positionPlaceFilterPlaceholder={t("positionPlace.filter")}
      positionPlaceNoMatchesLabel={t("positionPlace.noMatches")}
      positionPlaceCreateLabel={(title) =>
        t("positionPlace.createNamed", { title })
      }
      positionPlaceLabel={t("positionPlace.trigger")}
      positionPlaceSublabel={tGeography("unpositionedCount", {
        count: unpositionedCount,
        blocked: blockedUnpositionedCount,
      })}
    />
  );
}
