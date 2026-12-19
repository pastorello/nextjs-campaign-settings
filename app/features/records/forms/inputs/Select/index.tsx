import { useTranslations } from "next-intl";

import MetaValue from "@/app/lib/definitions/types/MetaValue";
import { ResolvedOption } from "@/app/lib/definitions/types/SelectOption";
import isValidDataArray from "@/app/lib/utils/validators/isValidDataArray";
import isValidString from "@/app/lib/utils/validators/isValidString";
import sortSelectOptions from "@/app/lib/utils/data/sortSelectOptions";
import { Field as KitField } from "@/app/components/forms/Field";
import { Select as KitSelect } from "@/app/components/forms/Select";
import ListboxSelect from "./ListboxSelect";

export interface SelectProps {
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
  shouldKeepOrder?: boolean;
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
  /** The submitted name; the registry passes the field's key. */
  name?: string | undefined;
  /** The control's id; the registry passes the field's key. */
  id?: string | undefined;
  /** This field's own validation message. */
  error?: string | undefined;
}

export interface SelectGroup {
  label: string;
  options: ResolvedOption[];
}

const Select = (props: SelectProps) => {
  const {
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
    name,
    id,
    error,
  } = props;
  const t = useTranslations("common.select");

  // A single choice without groups is a native select (SPEC-044 T12b).
  if (multiple !== true && groups.length === 0) {
    const select = (control: object = {}) => (
      <KitSelect
        {...control}
        name={name}
        aria-label={isValidString(label) ? undefined : ariaLabel}
        options={shouldKeepOrder ? options : sortSelectOptions(options)}
        value={isValidDataArray(value) ? value[0] : (value as string | number)}
        onChange={onChange}
        placeholder={t("placeholder")}
        disabled={disabled}
        className={buttonClassName}
      />
    );
    return isValidString(label) ? (
      <KitField label={label} error={error} id={id}>
        {select}
      </KitField>
    ) : (
      <div className="w-full">{select({ id })}</div>
    );
  }

  return <ListboxSelect {...props} />;
};

export default Select;
