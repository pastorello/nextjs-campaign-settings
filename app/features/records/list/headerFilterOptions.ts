import { fieldMeta } from "@/app/lib/config/pageMetaFields";
import isValidDataArray from "@/app/lib/utils/validators/isValidDataArray";
import resolveOptions from "@/app/lib/utils/data/resolveOptions";
import type OptionBundle from "@/app/lib/definitions/types/OptionBundle";
import type { ResolvedOption } from "@/app/lib/definitions/types/SelectOption";

/**
 * A column filter's options, in `resolveFieldValue`'s order: a table-backed
 * field's rows come from the request's bundle (TD-78), never its undeclared
 * `options`; a bundle without the table gives none rather than throwing.
 */
export default function headerFilterOptions(
  fieldKey: string,
  optionBundle: OptionBundle | undefined,
  t: Parameters<typeof resolveOptions>[1]
): ResolvedOption[] {
  const meta = fieldMeta[fieldKey];
  if (meta?.optionTable !== undefined) {
    return optionBundle?.[meta.optionTable] ?? [];
  }
  if (meta && isValidDataArray(meta.options)) {
    return resolveOptions(meta.options, t);
  }
  return [];
}
