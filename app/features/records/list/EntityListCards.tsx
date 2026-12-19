import listConfig from "@/app/lib/config/listConfig";
import renderFieldValue from "@/app/lib/utils/data/renderFieldValue";
import type { EntityListRowsProps } from "./EntityListTable";

/**
 * The admin list below `md` (TD-113): name, subtitle and the domain's first
 * two `listConfig` columns, so it cannot drift from the table.
 */
export default function EntityListCards({
  pageType,
  items,
  optionBundle,
  thumbnail,
  rowActions,
  t,
}: EntityListRowsProps) {
  const config = listConfig[pageType];
  return (
    <ul
      data-testid="entity-list-mobile"
      className="divide-y divide-rule md:hidden"
    >
      {items.map((item) => (
        <li
          key={item.id as number}
          className="flex items-center justify-between gap-3 py-4"
        >
          {thumbnail(item)}
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold text-ink">
              {renderFieldValue("name", item.name, t)}
            </div>
            {config.subtitleField && (
              <div className="truncate text-ink-muted">
                {renderFieldValue(
                  config.subtitleField,
                  item[config.subtitleField],
                  t
                )}
              </div>
            )}
            {config.columns.slice(0, 2).map((column) => (
              <div key={column.fieldKey} className="truncate text-ink-muted">
                <span className="font-medium">{t(column.labelKey)}:</span>{" "}
                {renderFieldValue(
                  column.fieldKey,
                  item[column.fieldKey],
                  t,
                  optionBundle
                )}
              </div>
            ))}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {rowActions(item)}
          </div>
        </li>
      ))}
    </ul>
  );
}
