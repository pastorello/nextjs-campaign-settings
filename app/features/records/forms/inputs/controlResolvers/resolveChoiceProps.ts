import ControlType from "@/app/lib/definitions/types/ControlType";
import type MetaValue from "@/app/lib/definitions/types/MetaValue";
import type FormField from "@/app/lib/definitions/interfaces/forms/FormField";
import resolveOptions from "@/app/lib/utils/data/resolveOptions";
import type { ControlResolverInput } from "./ControlResolver";

/**
 * `MetaValue` has no `null`, so a table-backed single select's "no selection"
 * (SPEC-006 decision 8) is a sentinel inside the widget only: the value
 * handed to `setField` on a real choice is the actual `null`.
 */
export const NO_SELECTION = -1;

const isEmpty = (value: MetaValue) => value === null || value === "";

/** A table-backed select: its rows as options, nothing picked as a sentinel. */
function resolveTableChoice(
  { fieldName, meta, value, setField, t }: ControlResolverInput,
  optionTable: NonNullable<FormField["options"]> | undefined,
  isMultiple: boolean
): Partial<FormField> {
  const rows = optionTable ?? [];
  if (isMultiple) {
    return { value: isEmpty(value) ? [] : value, options: rows };
  }
  return {
    value: isEmpty(value) ? NO_SELECTION : value,
    onChange: (choice: MetaValue) =>
      setField(
        fieldName,
        choice === NO_SELECTION ? (null as unknown as MetaValue) : choice
      ),
    options: [
      {
        value: NO_SELECTION,
        label: t(meta?.noneOptionKey ?? "npc.fields.faction.noneOption"),
      },
      ...rows,
    ],
  };
}

/** A select or multiselect: its options, from a table or declared in the meta. */
export default function resolveChoiceProps(
  input: ControlResolverInput
): Partial<FormField> {
  const { meta, optionBundle, t } = input;
  const isMultiple = meta?.controlType === ControlType.Multiselect;
  const multiple = isMultiple ? { multiple: true } : {};
  const optionTable = meta?.optionTable;

  if (optionTable !== undefined) {
    return {
      ...resolveTableChoice(input, optionBundle?.[optionTable], isMultiple),
      ...multiple,
    };
  }
  const declaredOptions = meta?.options;
  return {
    ...(declaredOptions === undefined
      ? {}
      : { options: resolveOptions<string | number>(declaredOptions, t) }),
    ...multiple,
  };
}
