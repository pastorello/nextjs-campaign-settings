"use client";

import { useTranslations } from "next-intl";

import type FieldErrorMessage from "@/app/lib/definitions/types/FieldErrorMessage";

const CONTROL_CLASS =
  "h-[32px] w-full rounded-md border border-rule-strong bg-surface-raised px-[5px] text-sm text-ink focus:outline-2 focus:outline-offset-1 focus:outline-focus aria-invalid:border-danger";

/** A whole-number part of a world date — its year or day — with its error. */
export default function WorldDateNumberField({
  id,
  label,
  value,
  min,
  max,
  error,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  min?: number | undefined;
  max?: number | undefined;
  error: FieldErrorMessage | undefined;
  onChange: (value: string) => void;
}) {
  const t = useTranslations("common.fieldErrors");
  const errorId = `${id}-error`;
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-sm font-semibold text-ink"
      >
        {label}
      </label>
      <input
        id={id}
        type="number"
        min={min}
        max={max}
        step={1}
        className={CONTROL_CLASS}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        {...(error
          ? { "aria-invalid": true, "aria-describedby": errorId }
          : {})}
      />
      {error && (
        <p id={errorId} className="mt-1 text-sm text-danger">
          {t(error.key, error.values)}
        </p>
      )}
    </div>
  );
}
