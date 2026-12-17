import ControlType from "@/app/lib/definitions/types/ControlType";
import FieldType from "@/app/lib/definitions/types/FieldType";
import PageMeta from "@/app/lib/definitions/interfaces/meta/PageMeta";
import searchAliasesValidator, {
  splitSearchAliases,
} from "@/app/lib/utils/validators/searchAliasesValidator";

/**
 * A record's other names, one per line (SPEC-041, ADR-0029): matched by the
 * name search, never shown in place of the name. Not `dmOnly` (SPEC-041 §9
 * decision 2) — the help text warns against secrets.
 *
 * Declared once and composed twice, like `imageMeta`: `pageMetaFields`
 * carries it for the sixteen metadata-driven domains, and `zoneMeta` for
 * places (SPEC-043), whose edit panel sits outside the metadata layer
 * (ADR-0011) but consumes this same validator and these same keys.
 */
const searchAliasesMeta = {
  metaField: "searchAliases",
  labelKey: "common.fields.searchAliases.label",
  defaultValue: "",
  placeholderKey: "common.fields.searchAliases.placeholder",
  helpKey: "common.fields.searchAliases.help",
  fieldType: FieldType.string,
  controlType: ControlType.Textarea,
  validator: searchAliasesValidator(),
  getDatum: (datum: string | null) =>
    splitSearchAliases(datum ?? "").join(", "),
} satisfies PageMeta;

export default searchAliasesMeta;
