import FieldType from "@/app/lib/definitions/types/FieldType";
import type PageMeta from "@/app/lib/definitions/interfaces/meta/PageMeta";

/**
 * The `inputMode` a free-typed whole-number field asks a phone for, so it
 * opens the number pad instead of the full keyboard (browser QA sweep,
 * 2026-12-17).
 *
 * Only when the field's own validator rejects a negative number: the iOS
 * number pad has no minus key, so a field that accepts one (an attack
 * modifier, a year before the epoch) keeps the full keyboard rather than
 * becoming impossible to fill on an iPhone.
 */
export default function numericInputMode(
  meta: PageMeta | undefined
): "numeric" | undefined {
  if (meta?.fieldType !== FieldType.integer) return undefined;
  return meta.validator.safeParse(-1).success ? undefined : "numeric";
}
