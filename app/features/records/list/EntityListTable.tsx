import type { ReactNode } from "react";

import listConfig from "@/app/lib/config/listConfig";
import renderFieldValue from "@/app/lib/utils/data/renderFieldValue";
import type ListItem from "@/app/lib/definitions/interfaces/ListItem";
import type OptionBundle from "@/app/lib/definitions/types/OptionBundle";
import type PageType from "@/app/lib/definitions/types/PageType";
import type ServerTranslator from "@/app/lib/definitions/types/ServerTranslator";
import SortableHeader from "./SortableHeader";

const NAME_FIELD = "name";

export interface EntityListRowsProps {
  pageType: PageType;
  items: ListItem[];
  optionBundle: OptionBundle | undefined;
  /** The row's thumbnail, or nothing for a domain without images. */
  thumbnail: (item: ListItem) => ReactNode;
  rowActions: (item: ListItem) => ReactNode;
  t: ServerTranslator;
}

function EntityListHeader({
  pageType,
  optionBundle,
  t,
}: Pick<EntityListRowsProps, "pageType" | "optionBundle" | "t">) {
  const config = listConfig[pageType];
  return (
    <thead className="border-b-2 border-accent text-left font-display text-sm font-medium uppercase tracking-[.08em] text-ink-muted">
      <tr>
        <th scope="col" className="px-4 py-5 font-medium sm:pl-6">
          <SortableHeader
            label={t("common.table.name")}
            fieldKey={NAME_FIELD}
            isFiltrable={false}
          />
        </th>
        {config.columns.map((column) => (
          <th
            key={column.fieldKey}
            scope="col"
            className="px-3 py-5 font-medium"
          >
            {column.sortable === false ? (
              t(column.labelKey)
            ) : (
              <SortableHeader
                label={t(column.labelKey)}
                fieldKey={column.fieldKey}
                isFiltrable={column.isFiltrable ?? true}
                optionBundle={optionBundle}
              />
            )}
          </th>
        ))}
        <th
          scope="col"
          className="relative flex justify-center py-5 pl-6 pr-3 font-medium"
        >
          {t("common.table.actions")}
        </th>
      </tr>
    </thead>
  );
}

/**
 * The admin list from `md` up: Cinzel header over an accent rule, zebra
 * rows (SPEC-035 §5.4), sortable and filterable column headers (TD-78).
 */
export default function EntityListTable({
  pageType,
  items,
  optionBundle,
  thumbnail,
  rowActions,
  t,
}: EntityListRowsProps) {
  const config = listConfig[pageType];
  return (
    <table
      data-testid="entity-list-table"
      className="hidden min-w-full text-ink md:table"
    >
      <EntityListHeader pageType={pageType} optionBundle={optionBundle} t={t} />
      <tbody>
        {items.map((item) => (
          <tr
            key={item.id as number}
            className="w-full border-b border-rule py-3 even:bg-surface-alt last-of-type:border-none"
          >
            <td className="whitespace-nowrap py-3 pl-6 pr-3">
              <div className="flex items-center gap-3">
                {thumbnail(item)}
                {/* A div, not a p: a rich-text value renders its own div. */}
                <div>
                  <strong>{renderFieldValue(NAME_FIELD, item.name, t)}</strong>
                  {config.subtitleField && (
                    <>
                      <br />
                      {renderFieldValue(
                        config.subtitleField,
                        item[config.subtitleField],
                        t
                      )}
                    </>
                  )}
                </div>
              </div>
            </td>
            {config.columns.map((column) => (
              <td key={column.fieldKey} className="p-3">
                {renderFieldValue(
                  column.fieldKey,
                  item[column.fieldKey],
                  t,
                  optionBundle
                )}
              </td>
            ))}
            <td className="whitespace-nowrap py-3 pl-6 pr-3">
              <div className="flex items-center justify-end gap-2">
                {rowActions(item)}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
