"use client";

import { Field, Select } from "@headlessui/react";
import { useTranslations } from "next-intl";

import zoneGridMeta from "@/app/lib/config/geography/zoneGridMeta";
import gridScales from "@/app/lib/config/geography/grid-scales";
import type GridScale from "@/app/lib/definitions/enums/geography/GridScale";
import ZoneGridMetaField from "@/app/lib/definitions/enums/geography/ZoneGridMetaField";
import FormLabel from "@/app/features/records/forms/inputs/FormLabel";

/** Narrows the stored raw string through the meta's own validator. */
export function toInitialScale(gridScale: string | null): GridScale {
  const parsed =
    zoneGridMeta[ZoneGridMetaField.gridScale].validator.safeParse(gridScale);
  return parsed.success
    ? parsed.data
    : zoneGridMeta[ZoneGridMetaField.gridScale].defaultValue;
}

/**
 * A native select: the four scales are a ladder (dungeon → continent) that
 * the generic control would alphabetize.
 */
export default function GridScaleSelect({
  value,
  onChange,
}: {
  value: GridScale;
  onChange: (scale: GridScale) => void;
}) {
  const t = useTranslations();
  return (
    <Field className="w-full">
      <FormLabel
        label={t(zoneGridMeta[ZoneGridMetaField.gridScale].labelKey)}
      />
      <Select
        value={value}
        onChange={(event) => onChange(toInitialScale(event.target.value))}
        className="flex h-[32px] w-full items-center rounded-md border bg-surface-raised px-[5px]"
      >
        {gridScales.map((option) => (
          <option key={option.value} value={option.value}>
            {t(option.labelKey)}
          </option>
        ))}
      </Select>
    </Field>
  );
}
