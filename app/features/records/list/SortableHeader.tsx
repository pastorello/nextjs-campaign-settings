"use client";

import { useTranslations } from "next-intl";

import useColumnSort from "@/app/lib/hooks/useColumnSort";
import useFilterController from "@/app/lib/hooks/useFilterController";
import SortButton from "./SortButton";
import headerFilterOptions from "./headerFilterOptions";
import Select from "@/app/features/records/forms/inputs/Select";
import MetaConfigKey from "@/app/lib/definitions/types/MetaConfigKey";
import OptionBundle from "@/app/lib/definitions/types/OptionBundle";

interface SortableHeaderProps {
  label: string;
  fieldKey: MetaConfigKey;
  isSortable?: boolean;
  isFiltrable?: boolean;
  /**
   * The request's table-backed options (SPEC-006 §7, decision 10) — where a
   * field declaring `optionTable` rather than static `options` finds its
   * filter's rows (TD-78).
   */
  optionBundle?: OptionBundle | undefined;
}

const SortableHeader = ({
  label,
  fieldKey,
  isSortable = true,
  isFiltrable = true,
  optionBundle,
}: SortableHeaderProps) => {
  const t = useTranslations();
  const { onFilter, isActive, filterValue } = useFilterController(fieldKey);
  const { direction, onSort } = useColumnSort(fieldKey);
  let LabelComponent = <span>{label}</span>;

  if (isFiltrable === true) {
    LabelComponent = (
      <Select
        value={isActive ? filterValue : -1}
        onChange={onFilter}
        options={[
          { value: -1, label },
          ...headerFilterOptions(fieldKey, optionBundle, t),
        ]}
        ariaLabel={label}
      />
    );
  }

  return (
    <div className="flex items-center gap-2">
      {/* The table header sets Cinzel, uppercase and tracked (SPEC-035
          §5.2); a filter is a control, not a label, so it reads in the
          text face like every other input. */}
      <div
        className={
          isFiltrable === true
            ? "flex-1 font-text text-base normal-case tracking-normal text-ink"
            : "flex-1"
        }
      >
        {LabelComponent}
      </div>
      {isSortable === true && (
        <div className="w-[30px] shrink-0">
          <SortButton direction={direction} onClick={onSort} label={label} />
        </div>
      )}
    </div>
  );
};

export default SortableHeader;
