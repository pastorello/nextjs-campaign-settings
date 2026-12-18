import clsx from "clsx";
import { useId, type ComponentProps, type ReactNode } from "react";

/** The props `Field` wires onto its control. */
export type FieldControlProps = Pick<
  ComponentProps<"input">,
  "id" | "aria-describedby" | "aria-invalid"
>;

export interface FieldProps {
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  /** The control's id; generated when absent. */
  id?: string | undefined;
  className?: string | undefined;
  children: (control: FieldControlProps) => ReactNode;
}

export function Field({
  label,
  hint,
  error,
  id,
  className,
  children,
}: FieldProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const hintId = `${controlId}-hint`;
  const errorId = `${controlId}-error`;
  const describedBy =
    [hint && hintId, error && errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={clsx("w-full", className)}>
      <label
        htmlFor={controlId}
        className="mb-1.5 block text-sm font-semibold text-ink"
      >
        {label}
      </label>
      {children({
        id: controlId,
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
      })}
      {hint && (
        <p id={hintId} className="mt-1 text-sm text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
