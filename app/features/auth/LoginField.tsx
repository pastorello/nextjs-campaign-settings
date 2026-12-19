import type { ComponentProps, ComponentType } from "react";

interface LoginFieldProps extends ComponentProps<"input"> {
  id: string;
  label: string;
  Icon: ComponentType<{ className?: string }>;
}

/** One sign-in input with its label and a leading icon. */
export default function LoginField({
  id,
  label,
  Icon,
  ...inputProps
}: LoginFieldProps) {
  return (
    <div>
      <label
        className="mb-3 mt-5 block text-sm font-medium text-ink"
        htmlFor={id}
      >
        {label}
      </label>
      <div className="relative">
        <input
          className="peer block w-full rounded-md border border-rule-strong bg-surface-raised py-[9px] pl-10 text-sm text-ink placeholder:text-ink-muted focus:outline-2 focus:outline-offset-1 focus:outline-focus"
          id={id}
          name={id}
          required
          {...inputProps}
        />
        <Icon className="pointer-events-none absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-ink-muted peer-focus:text-ink" />
      </div>
    </div>
  );
}
