"use client";

import { useTranslations } from "next-intl";

import { Dialog } from "@/app/components/overlays/Dialog";
import PlaceRemovalChoices from "./PlaceRemovalChoices";
import PlaceDeletionImpactLines from "./PlaceDeletionImpactLines";
import RemovalDialogActions from "./RemovalDialogActions";
import { usePlaceRemoval } from "./hooks/usePlaceRemoval";

interface RemovePlaceDialogProps {
  placeId: number;
  placeTitle: string;
  /** Where direct children/landmarks reparent to — named in the dialog. */
  parentTitle: string;
  /**
   * The root — the one zone with `parentId: null` (rule 1, §5) — is never
   * deletable, and the control is not rendered for it at all, rather than
   * rendered and then refusing (§5 edge cases).
   */
  isRoot: boolean;
  /** Opened from `MapOptionsButton`'s menu. */
  isOpen: boolean;
  onClose: () => void;
  /** The place was deleted; the caller should navigate off it. */
  onDeleted: () => void;
  /**
   * "Rimuovi dalla mappa" (SPEC-023 §5) — when given, the dialog asks
   * *which* removal the DM means instead of only confirming a delete, and
   * calls this back for the non-destructive answer. The un-place mutation
   * itself stays the caller's, the same split `onDeleted` uses.
   *
   * Absent is not "this place cannot be un-placed": it is a caller with no
   * un-place to offer at this moment — the map's own "Elimina questa mappa"
   * entry acts on the place you are standing inside, which has no marker
   * on this map to take off it, and §5's edge case for a place already in
   * the unpositioned pool asks for the same single-outcome dialog.
   */
  onUnplace?: () => void;
}

/**
 * The one question SPEC-023 asks when a place is removed — "off this map,
 * or gone for good?" — or, where only deleting is on offer, SPEC-010's
 * delete confirmation. Two named outcomes, never a checkbox modifying a
 * delete (§5.2); "definitivamente" is not a cascade (option A, 2026-09-24):
 * the children move up to the grandparent, and the counts say so before
 * either outcome is taken.
 */
export default function RemovePlaceDialog({
  placeId,
  placeTitle,
  parentTitle,
  isRoot,
  isOpen,
  onClose,
  onDeleted,
  onUnplace,
}: RemovePlaceDialogProps) {
  const t = useTranslations("geography.removePlace");
  const removal = usePlaceRemoval({
    placeId,
    placeTitle,
    isEnabled: isOpen && !isRoot,
    onClose,
    onDeleted,
    onUnplace,
  });
  const { impact, offersChoice } = removal;

  if (isRoot) return null;

  return isOpen ? (
    <Dialog
      title={
        offersChoice
          ? t("chooseTitle", { title: placeTitle })
          : t("confirmTitle", { title: placeTitle })
      }
      description={
        offersChoice ? t("chooseDescription") : t("confirmDescription")
      }
      size="sm"
      onClose={removal.close}
    >
      {removal.isLoading ? (
        <p className="text-sm text-ink-muted">{t("loading")}</p>
      ) : (
        impact !== null &&
        (offersChoice ? (
          <PlaceRemovalChoices
            impact={impact}
            placeTitle={placeTitle}
            parentTitle={parentTitle}
            value={removal.outcome}
            onChange={removal.chooseOutcome}
          />
        ) : (
          <div className="space-y-2 text-sm text-ink-muted">
            <PlaceDeletionImpactLines
              impact={impact}
              parentTitle={parentTitle}
            />
          </div>
        ))
      )}

      <RemovalDialogActions
        outcome={removal.outcome}
        isPending={removal.isSubmitting || removal.isLoading}
        labels={{
          cancel: t("cancel"),
          confirm: t("confirm"),
          confirmUnplace: t("confirmUnplace"),
        }}
        onCancel={removal.close}
        onConfirm={removal.confirm}
      />
    </Dialog>
  ) : null;
}
