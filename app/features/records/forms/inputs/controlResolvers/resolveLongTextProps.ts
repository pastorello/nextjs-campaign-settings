import type FormField from "@/app/lib/definitions/interfaces/forms/FormField";
import isValidString from "@/app/lib/utils/validators/isValidString";
import type { ControlResolverInput } from "./ControlResolver";
import { placeholderOf } from "./resolveTextProps";

/** A formatted-text editor: its placeholder and height (TD-120). */
export function resolveRichTextProps(
  input: ControlResolverInput
): Partial<FormField> {
  return {
    placeholder: placeholderOf(input),
    isTall: input.meta?.tall ?? false,
  };
}

/** A plain long-text box: as rich text, plus its help line (SPEC-041). */
export default function resolveTextareaProps(
  input: ControlResolverInput
): Partial<FormField> {
  const helpKey = input.meta?.helpKey;
  return {
    ...resolveRichTextProps(input),
    ...(isValidString(helpKey) ? { help: input.t(helpKey) } : {}),
  };
}
