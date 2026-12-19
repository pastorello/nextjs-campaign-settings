import MetaValue from "@/app/lib/definitions/types/MetaValue";
import { Field } from "@/app/components/forms/Field";
import { TextInput as KitTextInput } from "@/app/components/forms/TextInput";

interface TextInputProps {
  // MetaValue rather than string: the registry that renders this hands every
  // control the same shape (TD-08 step 4). A text field's value is a string in
  // practice, and String() keeps it one without asserting it.
  value: MetaValue;
  label?: string;
  onChange: (value: MetaValue) => void;
  placeholder?: string;
  /** The submitted name; the registry passes the field's key. */
  name?: string | undefined;
  /** The input's id; the registry passes the field's key. */
  id?: string | undefined;
  /** This field's own validation message, announced with the input. */
  error?: string | undefined;
  /**
   * The input's HTML `type`: `password` hides what is typed (SPEC-022's
   * account forms), `date` asks for a calendar date (SPEC-039). Not
   * `type`, which the control registry already passes every control as its
   * `ControlType`.
   */
  inputType?: "text" | "email" | "password" | "date";
  /** The browser's autofill hint, e.g. `current-password`. */
  autoComplete?: string | undefined;
  /** `numeric` opens a phone's number pad (see `numericInputMode`). */
  inputMode?: "numeric";
}

/** The registry's text control: `forms/Field` around `forms/TextInput` (SPEC-044 T12). */
const TextInput = ({
  value,
  label,
  onChange,
  placeholder,
  name,
  id,
  error,
  inputType = "text",
  autoComplete,
  inputMode,
}: TextInputProps) => {
  const input = (control: object = {}) => (
    <KitTextInput
      {...control}
      name={name}
      type={inputType}
      placeholder={placeholder}
      autoComplete={autoComplete}
      inputMode={inputMode}
      onChange={onChange}
      value={String(value ?? "")}
    />
  );

  return label ? (
    <Field label={label} error={error} id={id}>
      {input}
    </Field>
  ) : (
    <div className="w-full">{input({ id })}</div>
  );
};

export default TextInput;
