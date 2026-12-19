import MetaValue from "@/app/lib/definitions/types/MetaValue";
import { Field } from "@/app/components/forms/Field";
import { TextArea } from "@/app/components/forms/TextArea";

interface TextareaInputProps {
  // See TextInput: every control takes MetaValue and narrows it itself.
  value: MetaValue;
  label: string;
  onChange: (value: MetaValue) => void;
  placeholder?: string;
  /** See `PageMeta.tall` (TD-120) — a taller box for long-form content. */
  isTall?: boolean;
  /** A line of help under the box (`PageMeta.helpKey`, SPEC-041). */
  help?: string;
  /** The submitted name; the registry passes the field's key. */
  name?: string | undefined;
  /** The box's id; the registry passes the field's key. */
  id?: string | undefined;
  /** This field's own validation message, announced with the box. */
  error?: string | undefined;
}

/** The registry's long-text control: `forms/Field` around `forms/TextArea` (SPEC-044 T12c). */
const TextareaInput = ({
  value,
  label,
  onChange,
  placeholder,
  isTall,
  help,
  name,
  id,
  error,
}: TextareaInputProps) => (
  <Field label={label} hint={help} error={error} id={id}>
    {(control) => (
      <TextArea
        {...control}
        name={name}
        placeholder={placeholder}
        isTall={isTall}
        onChange={onChange}
        value={String(value ?? "")}
      />
    )}
  </Field>
);

export default TextareaInput;
