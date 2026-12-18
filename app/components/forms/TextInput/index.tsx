import clsx from "clsx";
import type { ComponentProps } from "react";

export interface TextInputProps extends Omit<
  ComponentProps<"input">,
  "onChange" | "type"
> {
  type?: "text" | "email" | "password" | "date" | undefined;
  onChange?: ((value: string) => void) | undefined;
}

export function TextInput({
  type = "text",
  onChange,
  className,
  ...props
}: TextInputProps) {
  return (
    <input
      {...props}
      type={type}
      onChange={(event) => onChange?.(event.target.value)}
      className={clsx(
        "min-h-11 w-full truncate rounded-md border border-rule-strong bg-surface-raised px-3 text-ink placeholder:text-ink-muted",
        "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus",
        "aria-invalid:border-danger",
        className
      )}
    />
  );
}
