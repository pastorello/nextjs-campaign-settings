"use client";

import {
  Field,
  Label,
  Listbox,
  ListboxButton,
  ListboxOption,
  ListboxOptions,
} from "@headlessui/react";
import { CheckIcon, ChevronDownIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";

import { SELECT_TONE_CLASSES, type SelectTone } from "./selectTone";

export interface HeaderSelectOption {
  value: string;
  label: string;
}

/**
 * One of the header's selects: the system, the language, a player's
 * campaign. By the DM's choice (2026-12-16) it is a native `<select>` on a
 * phone, in the drawer, where it opens the phone's own picker, and the
 * design system's styled listbox on a desktop, in the band and the account
 * menu. The caller says which (`native`), since it knows where it renders.
 */
export default function HeaderSelect({
  label,
  value,
  options,
  onChange,
  tone,
  native,
  disabled = false,
  describedBy,
}: {
  /** The accessible name; there is no visible label. */
  label: string;
  value: string;
  options: readonly HeaderSelectOption[];
  onChange: (value: string) => void;
  tone: SelectTone;
  native: boolean;
  disabled?: boolean;
  describedBy?: string | undefined;
}) {
  if (native) {
    return (
      <select
        aria-label={label}
        aria-describedby={describedBy}
        value={value}
        disabled={disabled}
        className={SELECT_TONE_CLASSES[tone]}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }

  const current = options.find((option) => option.value === value);

  return (
    <Field disabled={disabled} className="relative w-full">
      {/* A hidden label, not `aria-label`, so the button's name keeps the
          chosen value too (axe's label-content-name-mismatch; SPEC-038 T2). */}
      <Label className="sr-only">{label}</Label>
      <Listbox value={value} onChange={onChange} disabled={disabled}>
        <ListboxButton
          aria-describedby={describedBy}
          className={clsx(
            SELECT_TONE_CLASSES[tone],
            "flex items-center justify-between gap-2 text-left data-disabled:opacity-60"
          )}
        >
          <span className="truncate">{current?.label ?? value}</span>
          <ChevronDownIcon aria-hidden="true" className="size-4 shrink-0" />
        </ListboxButton>
        <ListboxOptions className="absolute right-0 z-[1200] mt-1 max-h-72 min-w-full overflow-auto rounded-md border border-rule-strong bg-surface-raised p-1 text-base text-ink shadow-lg focus:outline-none">
          {options.map((option) => (
            <ListboxOption
              key={option.value}
              value={option.value}
              className="group flex cursor-default items-center justify-between gap-3 rounded px-3 py-2 whitespace-nowrap select-none data-focus:bg-surface-alt data-selected:font-semibold"
            >
              {option.label}
              <CheckIcon
                aria-hidden="true"
                className="invisible size-4 text-accent group-data-selected:visible"
              />
            </ListboxOption>
          ))}
        </ListboxOptions>
      </Listbox>
    </Field>
  );
}
