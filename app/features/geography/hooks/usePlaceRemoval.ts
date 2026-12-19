"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import fetchPlaceDeletionImpact from "@/app/lib/data/maps/fetchPlaceDeletionImpact";
import deletePlace from "@/app/lib/data/maps/deletePlace";
import { notifyError, notifySuccess } from "@/app/lib/notifications/notify";
import RemovalOutcome from "@/app/lib/definitions/types/RemovalOutcome";
import { useRemovalImpact } from "./useRemovalImpact";

interface PlaceRemovalOptions {
  placeId: number;
  placeTitle: string;
  /** The root is never removable; nothing is fetched for it. */
  isEnabled: boolean;
  onClose: () => void;
  onDeleted: () => void;
  /** Absent: deleting is the only outcome, already chosen. */
  onUnplace?: (() => void) | undefined;
}

/**
 * `RemovePlaceDialog`'s state: the impact counts, the chosen outcome and
 * the confirm. Un-placing is the caller's mutation, like `onDeleted`'s
 * navigation; deleting runs SPEC-010's `deletePlace` here.
 */
export function usePlaceRemoval({
  placeId,
  placeTitle,
  isEnabled,
  onClose,
  onDeleted,
  onUnplace,
}: PlaceRemovalOptions) {
  const t = useTranslations("geography.removePlace");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [chosenOutcome, setChosenOutcome] = useState<RemovalOutcome | null>(
    null
  );
  const { impact, isLoading } = useRemovalImpact(
    isEnabled,
    () => fetchPlaceDeletionImpact(placeId),
    (error) => {
      console.error("Failed to load the place's deletion impact:", error);
      notifyError(t("errors.loadImpactFailed"));
      onClose();
    }
  );
  const offersChoice = onUnplace !== undefined;
  const outcome = offersChoice ? chosenOutcome : RemovalOutcome.delete;

  const close = () => {
    onClose();
    setChosenOutcome(null);
  };

  const remove = async () => {
    setIsSubmitting(true);
    try {
      await deletePlace(placeId);
      notifySuccess(t("success", { title: placeTitle }));
      close();
      onDeleted();
    } catch (error) {
      console.error("Failed to delete the place:", error);
      notifyError(t("errors.deleteFailed"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirm = () => {
    if (outcome !== RemovalOutcome.unplace) return void remove();
    close();
    onUnplace?.();
  };

  return {
    impact,
    isLoading,
    isSubmitting,
    offersChoice,
    outcome,
    chooseOutcome: setChosenOutcome,
    close,
    confirm,
  };
}
