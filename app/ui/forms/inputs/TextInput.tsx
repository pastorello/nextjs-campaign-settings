import { Field, Input } from "@headlessui/react";

import MetaValue from "@/app/lib/definitions/types/MetaValue";
import IconType from "../../buttons/BaseButton/IconType";
import Icon from "../../components/Icon";
import FormLabel from "./FormLabel";
import isValidString from "@/app/lib/utils/validators/isValidString";

interface TextInputProps {
  // MetaValue rather than string: the registry that renders this hands every
  // control the same shape (TD-08 step 4). A text field's value is a string in
  // practice, and String() keeps it one without asserting it.
  value: MetaValue;
  label?: string;
  onChange: (value: MetaValue) => void;
  placeholder?: string;
  icon?: IconType;
  /**
   * The input's HTML `type`: `password` hides what is typed (SPEC-022's
   * account forms), `date` asks for a calendar date (SPEC-039). Not
   * `type`, which the control registry already passes every control as its
   * `ControlType`.
   */
  inputType?: "text" | "email" | "password" | "date";
  /** The browser's autofill hint, e.g. `current-password`. */
  autoComplete?: string;
  /** `numeric` opens a phone's number pad (see `numericInputMode`). */
  inputMode?: "numeric";
}

const TextInput = ({
  value,
  label,
  onChange,
  placeholder,
  icon,
  inputType = "text",
  autoComplete,
  inputMode,
}: TextInputProps) => {
  return (
    <Field className="w-full">
      {isValidString(label) && <FormLabel label={label} />}
      <div className="relative">
        <Input
          placeholder={isValidString(placeholder) ? placeholder : ""}
          className="flex h-[32px] w-full items-center truncate rounded-md border border-rule-strong bg-surface-raised px-[5px] text-ink placeholder:text-ink-muted focus:outline-2 focus:outline-offset-1 focus:outline-focus"
          name="label"
          type={inputType}
          autoComplete={autoComplete}
          inputMode={inputMode}
          onChange={(event) => onChange(event.target.value)}
          value={String(value ?? "")}
        />
        {isValidString(icon) && (
          <Icon
            iconType={icon}
            className="absolute top-0 right-0 flex h-full items-center pr-3 text-ink-muted"
          />
        )}
      </div>
    </Field>
  );
};

export default TextInput;
