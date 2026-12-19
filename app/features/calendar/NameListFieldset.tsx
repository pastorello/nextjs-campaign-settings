"use client";

import TextInput from "@/app/features/records/forms/inputs/TextInput";

/** A fixed-length list of names — a year's months, a week's days. */
export default function NameListFieldset({
  legend,
  names,
  itemLabel,
  gridClassName,
  onChange,
}: {
  legend: string;
  names: readonly string[];
  itemLabel: (number: number) => string;
  /** The grid's columns, e.g. `sm:grid-cols-3`. */
  gridClassName: string;
  onChange: (names: string[]) => void;
}) {
  return (
    <fieldset className="rounded-md border border-rule p-3">
      <legend className="px-1 font-display text-sm font-medium text-ink">
        {legend}
      </legend>
      <div className={`grid gap-2 ${gridClassName}`}>
        {names.map((name, index) => (
          <TextInput
            key={index}
            label={itemLabel(index + 1)}
            value={name}
            onChange={(value) =>
              onChange(
                names.map((old, at) => (at === index ? String(value) : old))
              )
            }
          />
        ))}
      </div>
    </fieldset>
  );
}
