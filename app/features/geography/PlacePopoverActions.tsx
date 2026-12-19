"use client";

import type { ReactNode, Ref } from "react";
import { useTranslations } from "next-intl";
import type { NavigableChild } from "@/app/modules/maps/hooks/useNavigableChildren";
import type { POI } from "@/app/modules/maps/types/poi";

/** The dialogs the place popover can open; one at a time. */
export type PlacePopoverDialog = "attach" | "remove" | "reveal";

function ActionButton({
  onClick,
  children,
}: {
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-md border border-rule-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-alt"
    >
      {children}
    </button>
  );
}

/**
 * The entries that change the world, the DM's alone (SPEC-022 T7).
 *
 * "Rimuovi" is one entry for a zone and one for a landmark (SPEC-023): the
 * dialog behind it asks which of its two outcomes — off the map, or deleted
 * — is meant. It is styled as an ordinary entry, because the destructive
 * outcome is one of the answers inside, not what this button does.
 * "Rivela…" sits here rather than in the edit panels because the popover
 * holds the row id for both kinds (SPEC-022 T6b).
 */
export default function PlacePopoverActions({
  place,
  poi,
  onOpenDialog,
  onEditZone,
  onEditLandmark,
  ref,
}: {
  /** The zone, or `null` for a landmark. */
  place: NavigableChild | null;
  /** The landmark, or `null` for a zone. */
  poi: POI | null;
  onOpenDialog: (dialog: PlacePopoverDialog) => void;
  onEditZone: (place: NavigableChild) => void;
  onEditLandmark: (poi: POI) => void;
  ref?: Ref<HTMLDivElement>;
}) {
  const t = useTranslations("geography.popover");
  return (
    <div ref={ref} className="mb-3 flex flex-col gap-1">
      <ActionButton onClick={() => onOpenDialog("attach")}>
        {t("attach")}
      </ActionButton>
      {place && (
        <>
          <ActionButton onClick={() => onEditZone(place)}>
            {t("editZone")}
          </ActionButton>
          <ActionButton onClick={() => onOpenDialog("remove")}>
            {t("remove")}
          </ActionButton>
        </>
      )}
      <ActionButton onClick={() => onOpenDialog("reveal")}>
        {t("reveal")}
      </ActionButton>
      {poi && (
        <>
          <ActionButton onClick={() => onEditLandmark(poi)}>
            {t("editLandmark")}
          </ActionButton>
          <ActionButton onClick={() => onOpenDialog("remove")}>
            {t("remove")}
          </ActionButton>
        </>
      )}
    </div>
  );
}

/** "Apri mappa", for a zone; disabled, with the reason, until it has a map. */
export function OpenMapButton({
  place,
  onOpenMap,
  ref,
}: {
  place: NavigableChild;
  onOpenMap: (place: NavigableChild) => void;
  ref?: Ref<HTMLDivElement>;
}) {
  const t = useTranslations("geography.popover");
  const hasMap = place.mapImage !== null;
  return (
    <div ref={ref} className="flex flex-col gap-1">
      <button
        type="button"
        disabled={!hasMap}
        onClick={() => hasMap && onOpenMap(place)}
        className="rounded-md bg-accent px-3 py-1.5 font-display text-sm font-bold tracking-[.04em] text-on-accent hover:bg-accent-strong disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:text-ink-muted"
      >
        {t("openMap")}
      </button>
      {!hasMap && (
        <p className="text-sm text-ink-muted">{t("openMapUnavailable")}</p>
      )}
    </div>
  );
}
