"use client";

import { FormActions } from "@/app/components/forms/FormActions";
import RemovalOutcome from "@/app/lib/definitions/types/RemovalOutcome";

interface RemovalDialogActionsProps {
  /** `null` until the DM has picked: nothing to confirm yet (SPEC-023 §5.2). */
  outcome: RemovalOutcome | null;
  isPending: boolean;
  labels: { cancel: string; confirm: string; confirmUnplace: string };
  onCancel: () => void;
  onConfirm: () => void;
}

/** Cancel and confirm for a removal dialog, worded and coloured by outcome. */
export default function RemovalDialogActions({
  outcome,
  isPending,
  labels,
  onCancel,
  onConfirm,
}: RemovalDialogActionsProps) {
  return (
    <FormActions
      className="pt-2"
      cancelLabel={labels.cancel}
      onCancel={onCancel}
      submitLabel={
        outcome === RemovalOutcome.unplace
          ? labels.confirmUnplace
          : labels.confirm
      }
      onSubmit={onConfirm}
      isDestructive={outcome === RemovalOutcome.delete}
      isSubmitDisabled={outcome === null}
      isPending={isPending}
    />
  );
}
