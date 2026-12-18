import MetaValue from "@/app/lib/definitions/types/MetaValue";
import { Checkbox } from "@/app/components/forms/Checkbox";

interface CheckboxInputProps {
  label: string;
  // Compared with `=== true`: the registry hands every control a MetaValue.
  value: MetaValue;
  onChange: (checked: MetaValue) => void;
  /** The submitted name; the registry passes the field's key. */
  name?: string | undefined;
  /** The box's id; the registry passes the field's key. */
  id?: string | undefined;
  /** This field's own validation message, announced with the box. */
  error?: string | undefined;
}

/** The registry's yes/no control over `forms/Checkbox` (SPEC-044 T12c). */
const CheckboxInput = ({
  label,
  value,
  onChange,
  name,
  id,
  error,
}: CheckboxInputProps) => (
  <Checkbox
    label={label}
    name={name}
    id={id}
    error={error}
    checked={value === true}
    onChange={onChange}
  />
);

export default CheckboxInput;
