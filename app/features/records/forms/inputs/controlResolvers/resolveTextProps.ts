import type FormField from "@/app/lib/definitions/interfaces/forms/FormField";
import isValidString from "@/app/lib/utils/validators/isValidString";
import numericInputMode from "@/app/lib/utils/forms/numericInputMode";
import type { ControlResolverInput } from "./ControlResolver";

/** The meta's placeholder, resolved; empty when it declares none. */
export const placeholderOf = ({ meta, t }: ControlResolverInput) =>
  isValidString(meta?.placeholderKey) ? t(meta.placeholderKey) : "";

/** A one-line text field: its placeholder, and a number pad when it fits. */
export default function resolveTextProps(
  input: ControlResolverInput
): Partial<FormField> {
  const inputMode = numericInputMode(input.meta);
  return {
    placeholder: placeholderOf(input),
    ...(inputMode === undefined ? {} : { inputMode }),
  };
}
