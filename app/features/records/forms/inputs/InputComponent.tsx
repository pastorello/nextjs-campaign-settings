"use client";

import { useTranslations } from "next-intl";

import MetaValue from "@/app/lib/definitions/types/MetaValue";
import MetaConfigKey from "@/app/lib/definitions/types/MetaConfigKey";
import ControlType from "@/app/lib/definitions/types/ControlType";
import pageMetaFields, { fieldMeta } from "@/app/lib/config/pageMetaFields";
import FormField from "@/app/lib/definitions/interfaces/forms/FormField";
import OptionBundle from "@/app/lib/definitions/types/OptionBundle";

import controlComponents from "./controlComponents";
import controlResolvers from "./controlResolvers";

interface InputComponentProps {
  fieldName: MetaConfigKey;
  setField: (field: MetaConfigKey, value: MetaValue) => void;
  value: MetaValue;
  /** Resolves a table-backed field's select — absent renders it empty. */
  optionBundle?: OptionBundle | undefined;
  /** This field's own validation message, resolved for display. */
  error?: string | undefined;
}

/** One metadata-declared field, rendered by the control its meta names. */
const InputComponent = ({
  fieldName,
  setField,
  value,
  optionBundle,
  error,
}: InputComponentProps) => {
  const t = useTranslations();
  const { labelKey } = pageMetaFields[fieldName];
  // Read through `fieldMeta` (typed `PageMeta`): the registry's literal
  // per-field shapes don't all declare the optional keys a resolver reads.
  const meta = fieldMeta[fieldName];
  const controlType: ControlType = pageMetaFields[fieldName].controlType;

  const field: FormField = {
    label: labelKey ? t(labelKey) : "",
    value,
    onChange: (aValue: MetaValue) => setField(fieldName, aValue),
    type: controlType,
    ...controlResolvers[controlType]({
      fieldName,
      meta,
      value,
      setField,
      optionBundle,
      t,
    }),
  };

  const Component = controlComponents[controlType];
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
