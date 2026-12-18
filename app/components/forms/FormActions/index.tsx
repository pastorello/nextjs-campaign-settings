import clsx from "clsx";

import { Button } from "@/app/components/buttons/Button";

export interface FormActionsProps {
  submitLabel: string;
  cancelLabel?: string | undefined;
  /** Without it there is no cancel button. */
  onCancel?: (() => void) | undefined;
  /** Without it the action submits the surrounding form. */
  onSubmit?: (() => void) | undefined;
  isPending?: boolean | undefined;
  isSubmitDisabled?: boolean | undefined;
  /** The action deletes or removes something. */
  isDestructive?: boolean | undefined;
  className?: string | undefined;
}

/** A form's cancel and confirm buttons: cancel first, the action on the right. */
export function FormActions({
  submitLabel,
  cancelLabel,
  onCancel,
  onSubmit,
  isPending = false,
  isSubmitDisabled = false,
  isDestructive = false,
  className,
}: FormActionsProps) {
  return (
    <div className={clsx("flex justify-end gap-2", className)}>
      {onCancel && (
        <Button onClick={onCancel} variant="ghost" disabled={isPending}>
          {cancelLabel}
        </Button>
      )}
      <Button
        type={onSubmit ? "button" : "submit"}
        onClick={onSubmit}
        variant={isDestructive ? "danger" : "primary"}
        disabled={isSubmitDisabled}
        isPending={isPending}
      >
        {submitLabel}
      </Button>
    </div>
  );
}
