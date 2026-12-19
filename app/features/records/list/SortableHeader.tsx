"use client";

import { useDebouncedCallback } from "use-debounce";
import { useTranslations } from "next-intl";
import {
  ReadonlyURLSearchParams,
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";

import SortOrder from "@/app/lib/definitions/types/SortOrder";
import SortButton from "./SortButton";
import headerFilterOptions from "./headerFilterOptions";
import Select from "@/app/features/records/forms/inputs/Select";
import getSearchParam from "@/app/lib/utils/data/getSearchParam";
import MetaValue from "@/app/lib/definitions/types/MetaValue";
import SelectValueType from "@/app/lib/definitions/types/SelectValueType";
import QueryParam from "@/app/lib/definitions/interfaces/pages/QueryParam";
import OptionBundle from "@/app/lib/definitions/types/OptionBundle";

interface SortableHeaderProps {
  label: string;
  fieldKey: string;
  isSortable?: boolean;
  isFiltrable?: boolean;
  /**
   * The request's table-backed options (SPEC-006 §7, decision 10) — where a
   * field declaring `optionTable` rather than static `options` finds its
   * filter's rows (TD-78).
   */
  optionBundle?: OptionBundle | undefined;
}

/** Writes query terms into the URL, debounced, back to page 1 on a filter. */
function useReplaceQuery() {
  const pathname = usePathname();
  const router = useRouter();
  return useDebouncedCallback(
    (queryTerms: QueryParam[], searchParams: ReadonlyURLSearchParams) => {
      const params = new URLSearchParams(searchParams);
      queryTerms.forEach((item: QueryParam) => {
        if (item.value && Number(item.value) !== -1) {
          params.set(item.term, item.value);
          params.set("page", "1");
        } else {
          params.delete(item.term);
        }
      });
      router.replace(`${pathname}?${params.toString()}`);
    },
    300
  );
}

const SortableHeader = ({
  label,
  fieldKey,
  isSortable = true,
  isFiltrable = true,
  optionBundle,
}: SortableHeaderProps) => {
  const t = useTranslations();
  const searchParams = useSearchParams();

  const sortParam = searchParams.get("sort");
  const queryValue = getSearchParam(
    fieldKey,
    searchParams.get(fieldKey)
  ) as SelectValueType;
  const sortValue =
    sortParam === SortOrder.desc ? SortOrder.desc : SortOrder.asc;
  const isActive = queryValue !== null;
  let LabelComponent = <span>{label}</span>;

  const setSearchParams = useReplaceQuery();

  // MetaValue: this goes to a <Select>, and every control takes MetaValue
  // since TD-08 step 4. It is stringified for the URL regardless.
  const onFilter = (aValue: MetaValue) => {
    setSearchParams([{ term: fieldKey, value: String(aValue) }], searchParams);
  };
  const onSort = () => {
    setSearchParams(
      [
        {
          term: "sort",
          value: sortValue === SortOrder.asc ? SortOrder.desc : SortOrder.asc,
        },
        {
          term: "sortFields",
          value: JSON.stringify({
            [fieldKey]:
              sortValue === SortOrder.asc ? SortOrder.desc : SortOrder.asc,
          }),
        },
      ],
      searchParams
    );
  };

  if (isFiltrable === true) {
    LabelComponent = (
      <Select
        value={isActive ? queryValue : -1}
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
          <SortButton
            sortOrder={sortValue}
            onClick={onSort}
            isActive={isActive}
            label={label}
          />
        </div>
      )}
    </div>
  );
};

export default SortableHeader;
