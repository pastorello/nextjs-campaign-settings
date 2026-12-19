import MetaValue from "../../types/MetaValue";
import { ResolvedOption } from "../../types/SelectOption";
import ControlType from "../../types/ControlType";

interface FormField {
  label: string;
  value: MetaValue;
  onChange: (newVal: MetaValue) => void;
  type: ControlType;
  options?: ResolvedOption[];
  multiple?: boolean;
  placeholder?: string;
  /** See `PageMeta.tall` (TD-120) — read by `TextareaInput` and `RichTextInput`. */
  isTall?: boolean;
  /** See `PageMeta.helpKey` (SPEC-041) — read by `TextareaInput`. */
  help?: string;
  /** A whole-number text field's phone keyboard — see `numericInputMode`. */
  inputMode?: "numeric";
}

export default FormField;
