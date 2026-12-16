import { useTranslations } from "next-intl";
import MetaValue from "@/app/lib/definitions/types/MetaValue";
import {
  Listbox,
  ListboxButton,
  ListboxOptions,
  ListboxOption,
  Field,
  Label,
} from "@headlessui/react";

import FormLabel from "../FormLabel";
import Icon from "../../../components/Icon";
import IconType from "../../../buttons/BaseButton/IconType";
import { ResolvedOption } from "@/app/lib/definitions/types/SelectOption";
import isValidDataArray from "@/app/lib/utils/validators/isValidDataArray";
import isValidString from "@/app/lib/utils/validators/isValidString";
import sortSelectOptions from "@/app/lib/utils/data/sortSelectOptions";
import clsx from "clsx";
import { useId } from "react";

interface SelectProps {
  label?: string;
  // MetaValue, like the other three controls (TD-08 step 4). The component
  // already coped with being handed an array — see the isValidDataArray check
  // below — so this states what was true rather than changing it.
  value: MetaValue;
  onChange: (value: MetaValue) => void;
  options?: ResolvedOption[];
  multiple?: boolean;
  /**
   * Keeps `options` in the order given instead of alphabetizing them. A
   * month, an hour or a date system has an order of its own that sorting
   * by label would scramble (SPEC-038 T2).
   */
  keepOrder?: boolean;
  /**
   * Options under headings, drawn after `options` — the styled stand-in for
   * a native `<optgroup>` (SPEC-038 T2). Each group keeps its own order.
   */
  groups?: readonly SelectGroup[];
  /** The accessible name when no visible `label` is drawn (a hidden label). */
  ariaLabel?: string;
  disabled?: boolean;
  /** Extra classes for the button: a width, or a smaller height. */
  buttonClassName?: string;
}

export interface SelectGroup {
  label: string;
  options: ResolvedOption[];
}

const OPTION_CLASS =
  "relative cursor-default py-2 pr-9 pl-3 select-none data-focus:bg-surface-alt data-selected:font-semibold";

const Select = ({
  label,
  value,
  onChange,
  options = [],
  multiple,
  keepOrder = false,
  groups = [],
  ariaLabel,
  disabled = false,
  buttonClassName,
}: SelectProps) => {
  const t = useTranslations("common.select");
  const groupIdBase = useId();
  const allOptions = [...options, ...groups.flatMap((group) => group.options)];
  const selectedOption = allOptions.find((item) => {
    const currentValue = isValidDataArray(value) ? value[0] : value;
    return String(item.value) === String(currentValue);
  });

  const getDefaultLabel = (): string => {
    const defaultLabel =
      multiple === true || !isValidDataArray(allOptions)
        ? t("placeholder")
        : (allOptions[0]?.label ?? t("placeholder"));

    const valueLabel = selectedOption
      ? `${selectedOption.label}${
          isValidDataArray(value) && value.length > 1
            ? ` +${value.length - 1}`
            : ``
        }`
      : defaultLabel;

    return valueLabel;
  };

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
          <ListboxButton
            className={clsx(
              "flex w-full rounded-md border border-rule-strong bg-surface-raised text-ink focus:outline-2 focus:outline-offset-1 focus:outline-focus data-disabled:opacity-60",
              buttonClassName
            )}
          >
            <div className="flex h-[32px] flex-1 items-center truncate px-[5px]">
              {getDefaultLabel()}
            </div>
            <div className="flex h-[32px] w-[28px] items-center px-[5px]">
              <Icon iconType={IconType.chevronDown} />
            </div>
          </ListboxButton>
          <ListboxOptions className="absolute z-10 m-1 mt-1 max-h-60 w-full min-w-38 overflow-auto rounded-md border border-rule-strong bg-surface-raised p-[3px] text-ink">
            {(keepOrder ? options : sortSelectOptions(options)).map((item) => (
              <ListboxOption
                key={item.value}
                value={item.value}
                className={clsx(OPTION_CLASS, {
                  "bg-accent text-on-accent":
                    multiple === true &&
                    isValidDataArray(value) &&
                    value.some((item2) => String(item2) === String(item.value)),
                })}
              >
                {item.label}
              </ListboxOption>
            ))}
            {groups.map((group, index) => {
              const headingId = `${groupIdBase}-group-${index}`;
              return (
                <div key={group.label} role="group" aria-labelledby={headingId}>
                  <div
                    id={headingId}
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
            })}
          </ListboxOptions>
        </div>
      </Listbox>
    </Field>
  );
};

export default Select;
