import clsx from "clsx";
import { useId, type ComponentProps } from "react";

export interface CheckboxProps extends Omit<
  ComponentProps<"input">,
  "onChange" | "type"
> {
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  onChange?: ((checked: boolean) => void) | undefined;
}

export function Checkbox({
  label,
  hint,
  error,
  id,
  onChange,
  className,
  ...props
}: CheckboxProps) {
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
        className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold text-ink has-disabled:cursor-not-allowed has-disabled:opacity-50"
      >
        <input
          {...props}
          id={controlId}
          type="checkbox"
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          onChange={(event) => onChange?.(event.target.checked)}
          className="size-5 shrink-0 cursor-[inherit] accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        />
        {label}
      </label>
      {hint && (
        <p id={hintId} className="text-sm text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
