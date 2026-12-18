import clsx from "clsx";
import type { ComponentProps } from "react";

export interface TextAreaProps extends Omit<
  ComponentProps<"textarea">,
  "onChange"
> {
  onChange?: ((value: string) => void) | undefined;
  /** A taller box, for long-form text. */
  isTall?: boolean | undefined;
}

export function TextArea({
  onChange,
  isTall = false,
  className,
  ...props
}: TextAreaProps) {
  return (
    <textarea
      {...props}
      onChange={(event) => onChange?.(event.target.value)}
      className={clsx(
        "block w-full resize-none rounded-md border border-rule-strong bg-surface-raised px-3 py-2 text-ink placeholder:text-ink-muted",
        "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus",
        "aria-invalid:border-danger",
        isTall ? "h-70" : "h-38",
        className
      )}
    />
  );
}
