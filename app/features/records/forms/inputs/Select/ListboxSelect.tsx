import { ChevronDownIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  Listbox,
  ListboxButton,
  ListboxOptions,
  ListboxOption,
  Field,
  Label,
} from "@headlessui/react";
import clsx from "clsx";
import { useId } from "react";

import FormLabel from "@/app/features/records/forms/inputs/FormLabel";
import isValidDataArray from "@/app/lib/utils/validators/isValidDataArray";
import isValidString from "@/app/lib/utils/validators/isValidString";
import sortSelectOptions from "@/app/lib/utils/data/sortSelectOptions";
import type { SelectGroup, SelectProps } from ".";

const OPTION_CLASS =
  "relative cursor-default py-2 pr-9 pl-3 select-none data-focus:bg-surface-alt data-selected:font-semibold";

function SelectButton({
  label,
  className,
}: {
  label: string;
  className?: string | undefined;
}) {
  return (
    <ListboxButton
      className={clsx(
        "flex w-full rounded-md border border-rule-strong bg-surface-raised text-ink focus:outline-2 focus:outline-offset-1 focus:outline-focus data-disabled:opacity-60",
        className
      )}
    >
      <div className="flex h-11 flex-1 items-center truncate px-3">{label}</div>
      <div className="flex h-11 w-7 items-center px-1">
        <ChevronDownIcon className="size-7" />
      </div>
    </ListboxButton>
  );
}

function ListboxGroup({ id, group }: { id: string; group: SelectGroup }) {
  return (
    <div role="group" aria-labelledby={id}>
      <div
        id={id}
        role="presentation"
        className="px-3 pt-2 pb-1 font-display text-sm tracking-[.08em] text-ink-muted uppercase"
      >
        {group.label}
      </div>
      {group.options.map((item) => (
        <ListboxOption
          key={item.value}
          value={item.value}
          className={OPTION_CLASS}
        >
          {item.label}
        </ListboxOption>
      ))}
    </div>
  );
}

/** Multiple choice, or options under headings: the Headless UI listbox. */
const ListboxSelect = ({
  label,
  value,
  onChange,
  options = [],
  multiple,
  shouldKeepOrder = false,
  groups = [],
  ariaLabel,
  disabled = false,
  buttonClassName,
}: SelectProps) => {
  const t = useTranslations("common.select");
  const groupIdBase = useId();
  const current = isValidDataArray(value) ? value[0] : value;
  const selectedOption = [
    ...options,
    ...groups.flatMap((group) => group.options),
  ].find((item) => String(item.value) === String(current));
  const extraCount =
    isValidDataArray(value) && value.length > 1 ? ` +${value.length - 1}` : "";
  const buttonLabel = selectedOption
    ? `${selectedOption.label}${extraCount}`
    : t("placeholder");

  return (
    <Field className="w-full" data-testid="form-select" disabled={disabled}>
      {isValidString(label) ? (
        <FormLabel label={label} />
      ) : (
        // A hidden label rather than `aria-label`: Headless UI names the
        // button from its label *and* its own text, so the chosen value
        // stays part of the name (axe's label-content-name-mismatch).
        isValidString(ariaLabel) && (
          <Label className="sr-only">{ariaLabel}</Label>
        )
      )}
      <Listbox
        value={value}
        onChange={onChange}
        multiple={multiple === true}
        disabled={disabled}
      >
        <div className="relative">
          <SelectButton label={buttonLabel} className={buttonClassName} />
          <ListboxOptions className="absolute z-10 m-1 mt-1 max-h-60 w-full min-w-38 overflow-auto rounded-md border border-rule-strong bg-surface-raised p-[3px] text-ink">
            {(shouldKeepOrder ? options : sortSelectOptions(options)).map(
              (item) => (
                <ListboxOption
                  key={item.value}
                  value={item.value}
                  className={clsx(OPTION_CLASS, {
                    "bg-accent text-on-accent":
                      multiple === true &&
                      isValidDataArray(value) &&
                      value.some(
                        (item2) => String(item2) === String(item.value)
                      ),
                  })}
                >
                  {item.label}
                </ListboxOption>
              )
            )}
            {groups.map((group, index) => (
              <ListboxGroup
                key={group.label}
                id={`${groupIdBase}-group-${index}`}
                group={group}
              />
            ))}
          </ListboxOptions>
        </div>
      </Listbox>
    </Field>
  );
};

export default ListboxSelect;
