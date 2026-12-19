"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { useTranslations } from "next-intl";

interface MapOptionsButtonProps {
  /** Whether the place currently being viewed already has a map. */
  hasMap: boolean;
  /** The root has no "delete this map" option — rule 1, SPEC-010. */
  isRoot: boolean;
  onReplaceMap: () => void;
  onDeleteMap: () => void;
  // Opens the grid configuration panel (SPEC-015 T5). The entry only
  // renders when the place has a map image — without one there is no
  // aspect ratio to derive a height from, and §5's edge-case table says
  // the configuration surface does not exist at all.
  onConfigureGrid: () => void;
  /** Which campaigns see the place in view (SPEC-022 T7). */
  onReveal: () => void;
}

/**
 * The map's own "administer this map" entry point (usability fix,
 * 2026-08-17): replaces two separate, always-visible floating corner
 * controls (`MapUploadControl`, `RemovePlaceDialog`) with a single icon
 * trigger, sitting in `MapControls`' own zoom/reset/fullscreen stack via
 * its `extraControls` slot, that opens a small menu with just those two
 * actions. Distinguished from `MapContextMenu`'s entries by scope: those
 * add *content* to the map (a marker, a place, a sub-map, an attached
 * entity); these two administer the map itself, regardless of where on it
 * you last clicked — hence a fixed control, not a right-click item.
 */
export default function MapOptionsButton({
  hasMap,
  isRoot,
  onReplaceMap,
  onDeleteMap,
  onConfigureGrid,
  onReveal,
}: MapOptionsButtonProps) {
  const t = useTranslations("geography.mapOptions");
  const tMapUpload = useTranslations("geography.mapUpload");
  const tRemovePlace = useTranslations("geography.removePlace");
  // Namespaced one level up from its siblings on purpose: the test-side
  // `next-intl` mock returns the key passed to `t`, and `removePlace`'s
  // menu entry already renders as the bare leaf "trigger" there — a second
  // "trigger" leaf would make the two entries indistinguishable by text.
  const tGeography = useTranslations("geography");
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-label={t("trigger")}
        title={t("trigger")}
        className="flex size-9 items-center justify-center rounded bg-surface-raised border border-rule hover:bg-surface-alt"
      >
        <Pencil className="size-5 text-ink-muted" />
      </button>

      {isOpen && (
        <div className="absolute bottom-0 right-full mr-2 flex w-56 flex-col gap-1 rounded-lg bg-surface-raised p-2 border border-rule">
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              onReplaceMap();
            }}
            className="rounded px-3 py-2 text-left text-sm text-ink hover:bg-surface-alt"
          >
            {hasMap ? tMapUpload("replaceSubmit") : tMapUpload("uploadSubmit")}
          </button>
          {hasMap && (
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onConfigureGrid();
              }}
              className="rounded px-3 py-2 text-left text-sm text-ink hover:bg-surface-alt"
            >
              {tGeography("gridConfig.trigger")}
            </button>
          )}
          {/* The place in view, the root included: the popover reveals a
              child, but nothing else reaches the root, and a player sees
              nothing until it is revealed (SPEC-022 T7). */}
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              onReveal();
            }}
            className="rounded px-3 py-2 text-left text-sm text-ink hover:bg-surface-alt"
          >
            {tGeography("popover.reveal")}
          </button>
          {!isRoot && (
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onDeleteMap();
              }}
              className="rounded px-3 py-2 text-left text-sm text-danger hover:bg-danger/10"
            >
              {tRemovePlace("trigger")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
