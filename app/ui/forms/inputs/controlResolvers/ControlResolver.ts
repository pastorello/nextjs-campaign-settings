import type MetaValue from "@/app/lib/definitions/types/MetaValue";
import type MetaConfigKey from "@/app/lib/definitions/types/MetaConfigKey";
import type FormField from "@/app/lib/definitions/interfaces/forms/FormField";
import type OptionBundle from "@/app/lib/definitions/types/OptionBundle";
import type PageMeta from "@/app/lib/definitions/interfaces/meta/PageMeta";

/** What a resolver reads to build one control's props. */
export interface ControlResolverInput {
  fieldName: MetaConfigKey;
  meta: PageMeta | undefined;
  value: MetaValue;
  setField: (field: MetaConfigKey, value: MetaValue) => void;
  optionBundle: OptionBundle | undefined;
  t: (key: string) => string;
}

/** The props one control type adds to, or overrides in, the common ones. */
export type ControlResolver = (
  input: ControlResolverInput
) => Partial<FormField>;
