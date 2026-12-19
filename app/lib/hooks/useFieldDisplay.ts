import { useTranslations } from "next-intl";

import { fieldMeta } from "@/app/lib/config/pageMetaFields";
import type { MetaDisplayValue } from "@/app/lib/definitions/interfaces/meta/PageMeta";
import resolveFieldValue from "@/app/lib/utils/data/resolveFieldValue";

/**
 * A record's fields as displayed: `show(field)` resolves the field's value
 * through its `PageMeta` (options, booleans, formatting), so a card names
 * the field once instead of repeating its meta, its value and the
 * translator at every line.
 */
export default function useFieldDisplay(record: object) {
  const t = useTranslations();
  const values = record as Record<string, unknown>;
  return (field: string, useShort?: boolean) =>
    resolveFieldValue(
      fieldMeta[field]!,
      // Every field a card shows is a column of its record: a display value.
      values[field] as MetaDisplayValue,
      t,
      useShort
    );
}
