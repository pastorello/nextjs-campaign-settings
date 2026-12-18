import clsx from "clsx";
import type { ComponentProps } from "react";

export interface SelectOption<TValue extends string | number> {
  value: TValue;
  label: string;
}

export interface SelectProps<TValue extends string | number> extends Omit<
  ComponentProps<"select">,
  "value" | "onChange" | "children"
> {
  options: readonly SelectOption<TValue>[];
  /** No match, `null` or `undefined` shows the placeholder. */
  value: TValue | null | undefined;
  onChange?: ((value: TValue) => void) | undefined;
  placeholder?: string | undefined;
}

const EMPTY = "";

export function Select<TValue extends string | number>({
  options,
  value,
  onChange,
  placeholder = "",
  className,
  ...props
}: SelectProps<TValue>) {
  const selected = options.find(
    (option) => value !== null && String(option.value) === String(value)
  );

  return (
    <select
      {...props}
      value={selected ? String(selected.value) : EMPTY}
      onChange={(event) => {
        const option = options.find(
          (item) => String(item.value) === event.target.value
        );
        if (option) onChange?.(option.value);
      }}
      className={clsx(
        "min-h-11 w-full rounded-md border border-rule-strong bg-surface-raised px-3 text-ink",
        "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus",
        "disabled:opacity-60 aria-invalid:border-danger",
        className
      )}
    >
      {!selected && (
        <option value={EMPTY} disabled hidden>
          {placeholder}
        </option>
      )}
      {options.map((option) => (
        <option key={option.value} value={String(option.value)}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
