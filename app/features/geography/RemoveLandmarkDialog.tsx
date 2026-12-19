"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import fetchLandmarkDeletionImpact from "@/app/lib/data/maps/fetchLandmarkDeletionImpact";
import { notifyError } from "@/app/lib/notifications/notify";
import RemovalOutcome from "@/app/lib/definitions/types/RemovalOutcome";
import { Dialog } from "@/app/components/overlays/Dialog";
import LandmarkRemovalChoices from "./LandmarkRemovalChoices";
import RemovalDialogActions from "./RemovalDialogActions";
import { useRemovalImpact } from "./hooks/useRemovalImpact";

interface RemoveLandmarkDialogProps {
  /** The landmark's database id — what the counts are read for. */
  landmarkId: number;
  landmarkTitle: string;
  /** The place enclosing the landmark — where its characters stay. */
  parentTitle: string;
  isOpen: boolean;
  onClose: () => void;
  /** "Rimuovi dalla mappa" — SPEC-017 T10's `unplaceLandmark`. */
  onUnplace: () => void;
  /** "Elimina definitivamente" — `usePOIManager.deletePOI`. */
  onDelete: () => void;
}

/**
 * SPEC-023's one question, worded for a landmark: the same two named
 * outcomes a place gets, on the other table. Replaces the pair of popover
 * entries T7 and SPEC-017 T10 left side by side, and absorbs TD-140's
 * bare confirmation — which asked "are you sure?" about one of the two
 * without ever mentioning the other.
 *
 * **One count, not three.** A landmark has no children to reparent, so of
 * the figures `RemovePlaceDialog` fetches only the characters apply. Since
 * TD-147, `deletePoi` detaches them from the landmark and leaves them in
 * its enclosing place, so the delete outcome says how many stay there —
 * fetched fresh the moment the dialog opens (`fetchLandmarkDeletionImpact`),
 * as the place dialog does, and nothing is confirmable until it arrives.
 * The un-place outcome needs no figure: its summary already says the
 * characters stay attached.
 *
 * Both outcomes are the caller's to perform, as they were when they were
 * two buttons: the mutations live in `usePOIManager`, which owns the
 * marker and the client-id mapping. This component only asks.
 */
export default function RemoveLandmarkDialog({
  landmarkId,
  landmarkTitle,
  parentTitle,
  isOpen,
  onClose,
  onUnplace,
  onDelete,
}: RemoveLandmarkDialogProps) {
  const t = useTranslations("geography.removeLandmark");
  const [outcome, setOutcome] = useState<RemovalOutcome | null>(null);
  const { impact, isLoading: isLoadingImpact } = useRemovalImpact(
    isOpen,
    () => fetchLandmarkDeletionImpact(landmarkId),
    (error) => {
      console.error("Failed to load the landmark's deletion impact:", error);
      notifyError(t("errors.loadImpactFailed"));
      onClose();
    }
  );

  const closeDialog = () => {
    onClose();
    setOutcome(null);
  };

  const handleConfirm = () => {
    if (outcome === null) return;
    closeDialog();
    if (outcome === RemovalOutcome.unplace) onUnplace();
    else onDelete();
  };

  return isOpen ? (
    <Dialog
      title={t("title", { title: landmarkTitle })}
      description={t("description")}
      size="sm"
      onClose={() => closeDialog()}
    >
      {impact === null ? (
        <p className="text-sm text-ink-muted">{t("loading")}</p>
      ) : (
        <LandmarkRemovalChoices
          impact={impact}
          landmarkTitle={landmarkTitle}
          parentTitle={parentTitle}
          value={outcome}
          onChange={setOutcome}
        />
      )}

      <RemovalDialogActions
        outcome={outcome}
        isPending={isLoadingImpact}
        labels={{
          cancel: t("cancel"),
          confirm: t("confirm"),
          confirmUnplace: t("confirmUnplace"),
        }}
        onCancel={closeDialog}
        onConfirm={handleConfirm}
      />
    </Dialog>
  ) : null;
}
