"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import { ChevronDownIcon } from "@heroicons/react/24/outline";

import MetaConfigKey from "@/app/lib/definitions/types/MetaConfigKey";
import { fieldMeta } from "@/app/lib/config/pageMetaFields";
import useFilterController from "@/app/lib/hooks/useFilterController";
import resolveOptions from "@/app/lib/utils/data/resolveOptions";

/**
 * Past this many options a group stops being chips and becomes a select
 * (SPEC-037 §5.4): a spell's level, a magic item's type and a domain card's
 * level wrap over several lines as chips, while every shorter group fits one.
 */
export const MAX_CHIP_OPTIONS = 8;

interface SelectButtoneryProps {
  fieldKey: MetaConfigKey;
  /** Leaves out the "All" chip; the select keeps its "All" entry. */
  omitAllButton?: boolean;
}

// The pill shape of the list toolbar's filters (SPEC-037 §5.4): outline at
// rest, filled ink when it is the active filter.
const CHIP_BASE =
  "inline-flex min-h-9 items-center justify-center rounded-full border px-3.5 text-[15px] " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";
const CHIP_REST =
  "border-rule-strong bg-surface-raised text-ink hover:border-accent hover:text-accent";
const CHIP_ACTIVE = "border-ink bg-ink text-surface-raised";

const GROUP_LABEL =
  "font-display text-sm font-semibold uppercase tracking-[0.12em] text-ink-muted";

/**
 * One filter of a list toolbar, from its field's `PageMeta` options: a row of
 * toggle chips (`aria-pressed`, TD-134), or a labelled select once the field
 * has more than `MAX_CHIP_OPTIONS` options. That select stays native,
 * checked and kept by SPEC-038 T2: SPEC-037 T2 already drew it in the
 * toolbar's own style (no browser arrow, the design system's chevron), and
 * its options are a ladder in the field's own order — a spell's level — that
 * the styled `Select` would alphabetize unless told not to. Either way the choice lives in the
 * URL through `useFilterController`, and "All" clears it.
 */
const SelectButtonery = ({
  fieldKey,
  omitAllButton = false,
}: SelectButtoneryProps) => {
  const t = useTranslations();
  const selectId = useId();
  const meta = fieldMeta[fieldKey];
  const options = resolveOptions(meta?.options ?? [], t);
  const label = meta?.labelKey ? t(meta.labelKey) : fieldKey;
  const { onFilter, isActive, filterValue } = useFilterController(fieldKey);

  if (options.length > MAX_CHIP_OPTIONS) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={selectId} className={GROUP_LABEL}>
          {label}
        </label>
        <div className="relative">
          <select
            id={selectId}
            className="min-h-10 appearance-none rounded-md border border-rule-strong bg-surface-raised py-1 pr-9 pl-3 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            value={isActive ? String(filterValue) : "-1"}
            onChange={(event) => onFilter(event.target.value)}
          >
            <option value="-1">{t("common.filters.all")}</option>
            {options.map((option) => (
              <option key={option.value} value={String(option.value)}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDownIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-2.5 size-5 -translate-y-1/2 text-ink-muted"
          />
        </div>
      </div>
    );
  }

  const chip = (
    key: string | number,
    pressed: boolean,
    onClick: () => void,
    text: string
  ) => (
    <button
      type="button"
      key={key}
      aria-pressed={pressed}
      className={`${CHIP_BASE} ${pressed ? CHIP_ACTIVE : CHIP_REST}`}
      onClick={onClick}
    >
      {text}
    </button>
  );

  return (
    <div
      role="group"
      aria-label={label}
      className="flex flex-wrap items-center gap-1.5"
    >
      <span aria-hidden="true" className={`${GROUP_LABEL} mr-1.5`}>
        {label}
      </span>
      {!omitAllButton &&
        chip(-1, !isActive, () => onFilter(-1), t("common.filters.all"))}
      {options.map((option) =>
        chip(
          option.value,
          option.value === filterValue,
          () => onFilter(option.value),
          option.label
        )
      )}
    </div>
  );
};

export default SelectButtonery;
