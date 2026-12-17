import MetaValue from "@/app/lib/definitions/types/MetaValue";
import { Fragment } from "react";
import { Description, Field, Textarea } from "@headlessui/react";

import FormLabel from "./FormLabel";
import isValidString from "@/app/lib/utils/validators/isValidString";
import clsx from "clsx";

interface TextareaInputProps {
  // See TextInput: every control takes MetaValue and narrows it itself.
  value: MetaValue;
  label: string;
  onChange: (value: MetaValue) => void;
  placeholder?: string;
  /** See `PageMeta.tall` (TD-120) — a taller box for long-form content. */
  tall?: boolean;
  /** A line of help under the box (`PageMeta.helpKey`, SPEC-041). */
  help?: string;
}
const TextareaInput = ({
  value,
  label,
  onChange,
  placeholder,
  tall,
  help,
}: TextareaInputProps) => {
  return (
    <Field className="w-full">
      {isValidString(label) && <FormLabel label={label} />}
      <div className="relative">
        <Textarea as={Fragment}>
          {({ focus, hover }) => (
            <textarea
              onChange={(event) => onChange(event.target.value)}
              value={String(value ?? "")}
              placeholder={isValidString(placeholder) ? placeholder : ""}
              className={clsx(
                "flex w-full resize-none! items-center rounded-md border border-rule-strong bg-surface-raised px-[5px] text-ink placeholder:text-ink-muted focus:outline-2 focus:outline-offset-1 focus:outline-focus",
                tall ? "h-[280px]" : "h-[150px]",
                {
                  "bg-surface-alt": focus,
                  shadow: hover,
                }
              )}
            ></textarea>
          )}
        </Textarea>
      </div>
      {isValidString(help) && (
        <Description className="mt-1 text-sm text-ink-muted">
          {help}
        </Description>
      )}
    </Field>
  );
};

export default TextareaInput;
