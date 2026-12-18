"use client";

import { useTranslations } from "next-intl";

import MetaValue from "@/app/lib/definitions/types/MetaValue";
import MetaConfigKey from "@/app/lib/definitions/types/MetaConfigKey";
import ControlType from "@/app/lib/definitions/types/ControlType";
import isValidString from "@/app/lib/utils/validators/isValidString";
import pageMetaFields, { fieldMeta } from "@/app/lib/config/pageMetaFields";
import FormField from "@/app/lib/definitions/interfaces/forms/FormField";
import OptionBundle from "@/app/lib/definitions/types/OptionBundle";
import resolveOptions from "@/app/lib/utils/data/resolveOptions";
import numericInputMode from "@/app/lib/utils/forms/numericInputMode";

import controlComponents from "./controlComponents";

/**
 * `MetaValue` has no `null` — every other control's value is always present
 * — so a table-backed field's "no selection" (SPEC-006 decision 8) needs a
 * sentinel in the widget, the same way `SortableHeader`'s own "no filter"
 * option already does. Confined to this one branch: the value this
 * component hands to `setField` on a real choice is the actual `null`, not
 * `-1` — the sentinel never reaches `usePageManager` or the mutation.
 */
const NO_SELECTION = -1;

interface InputComponentProps {
  fieldName: MetaConfigKey;
  setField: (field: MetaConfigKey, value: MetaValue) => void;
  // MetaValue is what the metadata layer actually produces; the narrower
  // union here rejected the mixed arrays it allows.
  value: MetaValue;
  /** Resolves a table-backed field's select — absent renders it empty. */
  optionBundle?: OptionBundle | undefined;
  /** This field's own validation message, resolved for display. */
  error?: string | undefined;
}

const InputComponent = ({
  fieldName,
  setField,
  value,
  optionBundle,
  error,
}: InputComponentProps) => {
  const t = useTranslations();

  const getFieldConfig = (): FormField => {
    const meta = pageMetaFields[fieldName];
    const labelKey = meta.labelKey;
    // Annotated as the enum: should a control type ever be declared by no
    // field, the literal registry type would make its comparison below
    // "impossible" to the compiler. (Since SPEC-041's aliases box every
    // control type is declared, so an assertion here is now a lint error.)
    const controlType: ControlType = meta.controlType;
    // `optionTable` read through `fieldMeta` (typed as `PageMeta`), not
    // `pageMetaFields` (its literal inferred type): reached through a
    // variable key, the registry's per-field shapes don't all declare
    // `optionTable`/`options` as a literal key, so a union access fails the
    // way `resolveFieldValue`'s own note about `getDatum` describes for the
    // same reason. `fieldMeta[fieldName]` is always defined in practice —
    // `MetaConfigKey` is exactly the set of real keys — the index signature
    // just can't say so.
    const optionTable = fieldMeta[fieldName]?.optionTable;
    // A table-backed single select stands "nothing picked" in for `null`;
    // a table-backed multiselect's nothing is the empty list (SPEC-022 T6's
    // reveals are the first metadata-driven one).
    const singleTable =
      optionTable !== undefined && controlType !== ControlType.Multiselect;
    const isEmpty = value === null || value === "";

    const result: FormField = {
      label: labelKey ? t(labelKey) : "",
      // `value` may genuinely be `null` at runtime for a table-backed field
      // (`MetaValue` doesn't say so — see `NO_SELECTION`); the sentinel
      // stands in only for what this control displays and emits.
      value:
        singleTable && isEmpty
          ? NO_SELECTION
          : optionTable !== undefined && isEmpty
            ? []
            : value,
      onChange: (aValue: MetaValue) =>
        setField(
          fieldName,
          singleTable && aValue === NO_SELECTION
            ? (null as unknown as MetaValue)
            : aValue
        ),
      type: controlType,
    };

    if (
      controlType === ControlType.Multiselect ||
      controlType === ControlType.Select
    ) {
      if (optionTable !== undefined) {
        const tableOptions = optionBundle?.[optionTable] ?? [];
        // Only one table-backed field exists today (SPEC-006), so its
        // "none" label is named directly rather than derived — a second one
        // would need its own copy anyway ("no faction" and "no supervisor"
        // are not the same word).
        // A multiselect has no "none" entry: picking nothing is nothing.
        result.options = singleTable
          ? [
              {
                value: NO_SELECTION,
                label: t(
                  fieldMeta[fieldName]?.noneOptionKey ??
                    "npc.fields.faction.noneOption"
                ),
              },
              ...tableOptions,
            ]
          : tableOptions;
      } else {
        const declaredOptions = fieldMeta[fieldName]?.options;
        if (declaredOptions !== undefined) {
          // The full union of every domain's options array is too wide for
          // TValue to infer (mixes string- and number-valued option lists);
          // FormField.options only ever needs the string | number default.
          result.options = resolveOptions<string | number>(declaredOptions, t);
        }
      }
      if (controlType === ControlType.Multiselect) {
        result.multiple = true;
      }
    }
    if (
      controlType === ControlType.Text ||
      controlType === ControlType.Textarea ||
      controlType === ControlType.RichText
    ) {
      const placeholderKey = fieldMeta[fieldName]?.placeholderKey;

      result.placeholder = isValidString(placeholderKey)
        ? t(placeholderKey)
        : "";
    }
    const inputMode =
      controlType === ControlType.Text
        ? numericInputMode(fieldMeta[fieldName])
        : undefined;
    if (inputMode !== undefined) {
      result.inputMode = inputMode;
    }
    if (
      controlType === ControlType.Textarea ||
      controlType === ControlType.RichText
    ) {
      result.tall = fieldMeta[fieldName]?.tall ?? false;
    }
    if (controlType === ControlType.Textarea) {
      const helpKey = fieldMeta[fieldName]?.helpKey;
      if (isValidString(helpKey)) result.help = t(helpKey);
    }
    return result;
  };

  const field = getFieldConfig();

  if (!field) {
    throw new Error(`Tipo non supportato: ${fieldName}`);
  }

  const Component = controlComponents[field.type];
  return (
    <Component
      {...field}
      name={fieldName}
      id={fieldName}
      error={error}
      key={fieldName}
    />
  );
};

export default InputComponent;
