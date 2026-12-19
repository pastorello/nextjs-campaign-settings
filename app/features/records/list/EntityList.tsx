import { DownloadIcon } from "lucide-react";
import type { ReactNode } from "react";
import { getLocale, getTranslations } from "next-intl/server";

import renderFieldValue from "@/app/lib/utils/data/renderFieldValue";
import listConfig from "@/app/lib/config/listConfig";
import pagesConfig from "@/app/lib/config/pagesConfig";
import isArrayEmpty from "@/app/lib/utils/validators/isArrayEmpty";
import ListItem from "@/app/lib/definitions/interfaces/ListItem";
import PageType from "@/app/lib/definitions/types/PageType";
import { SearchParamsInput } from "@/app/lib/data/validateParams";
import fetchListItems from "@/app/lib/data/lists/fetchListItems";
import fetchOptionBundle from "@/app/lib/data/options/fetchOptionBundle";
import type OptionBundle from "@/app/lib/definitions/types/OptionBundle";
import { EditRecordDialog } from "@/app/features/records/EditRecordDialog";
import exportHref from "@/app/lib/utils/export/exportHref";

import fetchDerivedAncestry from "@/app/lib/data/maps/fetchDerivedAncestry";
import { toDerivedPlacements } from "@/app/modules/maps/lib/utils/deriveEntityAncestry";
import type DerivedPlacement from "@/app/lib/definitions/interfaces/maps/DerivedPlacement";

import SortableHeader from "./SortableHeader";
import { ResetButton } from "@/app/features/records/filters/ResetSearchButton";
import EmptyState from "@/app/components/feedback/EmptyState";
import RowActionsMenu from "./RowActionsMenu";
import LocationFilterControl from "@/app/features/geography/LocationFilterControl";
import ResolvedRecordLinks from "@/app/features/richText/ResolvedRecordLinks";
import RecordThumbnail from "@/app/components/images/RecordThumbnail";
import type RecordImageKeys from "@/app/lib/definitions/interfaces/images/RecordImageKeys";
import richTextValuesOf from "@/app/lib/utils/richText/richTextValuesOf";
import { ButtonLink } from "@/app/components/buttons/ButtonLink";
import { DownloadLink } from "@/app/components/buttons/DownloadLink";

const NAME_FIELD = "name";

/** Query params that page or order the list rather than narrow it. */
const NON_FILTER_PARAMS = new Set(["page", "sort"]);

/**
 * The admin list for any domain, driven by `listConfig` (TD-09).
 *
 * Replaces `SpellList`, `PngList`, `DeityList` and `MagicItemsList`, which were
 * ~110 lines each and differed only in their columns, their empty message and
 * which form the edit dialog opened. The metadata layer already knows how to
 * render every field, so that duplication was unnecessary by construction —
 * and it had produced three real defects in the deities list alone.
 *
 * Stays an async server component that fetches its own rows: the admin pages
 * wrap it in `<Suspense>` precisely so the query streams. Awaiting the fetch a
 * level up would make that boundary decorative.
 */

/**
 * The formatted text of the rows' inline features (SPEC-021 T4/T5), which
 * the edit dialog's feature editor shows — resolved with the rows' own
 * formatted fields, so a link in a feature resolves like one in a field.
 */
function featureTextsOf(items: readonly ListItem[]): string[] {
  return items.flatMap((item) =>
    Array.isArray(item.features)
      ? (item.features as { text?: unknown }[])
          .map((feature) => feature.text)
          .filter((text): text is string => typeof text === "string")
      : []
  );
}

export default async function EntityList<T extends object>(props: {
  pageType: PageType;
  /** The route's game system: record links resolve within it (SPEC-019). */
  system: string;
  searchParams?: SearchParamsInput | undefined;
  /**
   * The admin page's own "new" route, which the empty state's "Crea il
   * primo…" links to (SPEC-037 §5.6). The admin lists are a DM's only.
   */
  newItemHref?: string | undefined;
  /** The domain's form for one row, shown in the row's edit dialog. */
  editForm: (record: T, optionBundle: OptionBundle | undefined) => ReactNode;
}) {
  const t = await getTranslations();
  const locale = await getLocale();
  const config = listConfig[props.pageType];
  // Rows of a domain that can carry an image get a thumbnail beside the
  // name (SPEC-020 T4), its keys read in the same query as the rows.
  const hasImages = pagesConfig[props.pageType].fields.includes("imageId");
  const renderThumbnail = (item: ListItem) =>
    hasImages && (
      <RecordThumbnail
        image={item.image as RecordImageKeys | null | undefined}
        name={item.name as string}
      />
    );
  const listParams = await (props.searchParams ?? {});
  const items = await fetchListItems(props.pageType, listParams);

  // Attached after the fetch, not read from it: `fetchFiltered*`'s result
  // schema (`buildResultSchema`, keyed off `pagesConfig`) strips any key it
  // does not declare, and `location` deliberately isn't declared there (see
  // `pageMetaFields.ts`) — it is never part of the write schema.
  //
  // Reads the same `fetchDerivedAncestry` → `toDerivedPlacements` path
  // `EntityLibrary` uses for its public cards (TD-77) — the admin list used
  // to run its own `fetchEntityLocationSummaries`, agreeing with the public
  // path only because both independently relied on the same
  // `zoneId := poi.zoneId` invariant (ADR-0010). One path now, with the
  // admin list simply ignoring the `plane` field it has no column for.
  let placements: Record<number, DerivedPlacement> | null = null;
  if (props.pageType === PageType.Npc || props.pageType === PageType.Deity) {
    const linkedType = props.pageType === PageType.Npc ? "npc" : "deity";
    placements = toDerivedPlacements(await fetchDerivedAncestry(linkedType));
    for (const item of items) {
      item.location =
        placements[item.id as number]?.place ?? t("common.location.unknown");
    }
  }

  // Resolved once per request and passed down as a prop (SPEC-006 §7,
  // decision 10) — to the cells, the edit form and, since TD-78, the column
  // headers' filters.
  const optionBundle = await fetchOptionBundle(props.pageType);

  // A row's actions (SPEC-037 §5.6): "Modifica", then a "⋯" menu holding
  // the rest — "Posiziona sulla mappa" (NPCs and deities), the row's
  // Markdown export (SPEC-033 T1) and "Elimina…". Both keep the item's own
  // name in their accessible name (TD-136), which is what the e2e suite
  // matches row buttons by. The phone-viewport stacked row (TD-113) shows
  // the same pair.
  const renderRowActions = (item: ListItem) => (
    <>
      <EditRecordDialog
        triggerLabel={t("common.table.edit")}
        ariaLabel={t("common.table.editItem", {
          name: item.name as string,
        })}
        title={t(config.editModalTitleKey)}
      >
        {/* A row is the domain's record; `fetchListItems` only types it by field name. */}
        {props.editForm(item as T, optionBundle)}
      </EditRecordDialog>
      <RowActionsMenu
        pageType={props.pageType}
        id={item.id as number}
        name={item.name as string}
        exportHref={exportHref(props.pageType, locale, {
          id: String(item.id),
        })}
        {...(placements && {
          placement: {
            current: placements[item.id as number],
            unknownLabel: t("common.location.unknown"),
          },
        })}
      />
    </>
  );

  // Nothing under a filter is the filter's doing, and the table stays so
  // its header filters can be changed; nothing at all is an empty section,
  // which a DM fills from here (SPEC-037 §5.6).
  const isEmpty = isArrayEmpty(items);
  const isFiltered = Object.entries(listParams).some(
    ([key, value]) => !NON_FILTER_PARAMS.has(key) && Boolean(value)
  );
  if (isEmpty && !isFiltered) {
    return (
      <div className="mt-6 flow-root">
        {placements && <LocationFilterControl />}
        <EmptyState
          title={t(`${config.pageMessagesKey}.emptyTitle`)}
          description={t(`${config.pageMessagesKey}.emptyDescription`)}
          action={
            props.newItemHref && (
              <ButtonLink href={props.newItemHref}>
                {t(`${config.pageMessagesKey}.createFirst`)}
              </ButtonLink>
            )
          }
        />
      </div>
    );
  }

  // Formatted columns (factions' description) and the edit forms opened from
  // this list read the rows' record links, resolved in one batch (SPEC-019
  // T5) — the forms open a link to a deleted record unlinked.
  return (
    <ResolvedRecordLinks
      values={[
        ...richTextValuesOf(props.pageType, items),
        ...featureTextsOf(items),
      ]}
      system={props.system}
    >
      <div className="mt-6 flow-root">
        {placements && <LocationFilterControl />}
        {!isEmpty && (
          // Every page of the list under its current filter (SPEC-033 T1).
          <div className="mb-2 flex justify-end">
            <DownloadLink
              href={exportHref(props.pageType, locale, listParams)}
              variant="secondary"
            >
              <DownloadIcon className="mr-1 size-4" aria-hidden="true" />
              {t("common.table.exportList")}
            </DownloadLink>
          </div>
        )}
        <div className="block min-w-full align-middle md:inline-block">
          {/* SPEC-035 §5.4: a flat raised panel, not a featured `Card` (lists
              stay flat), with the header in Cinzel over an accent rule and
              zebra rows on `surface-alt`. */}
          <div className="rounded-lg border border-rule bg-surface-raised p-2 md:pt-0">
            <table
              data-testid="entity-list-table"
              className="hidden min-w-full text-ink md:table"
            >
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
              <tbody>
                {items?.map((item) => (
                  <tr
                    key={item.id as number}
                    className="w-full border-b border-rule py-3 even:bg-surface-alt last-of-type:border-none"
                  >
                    <td className="whitespace-nowrap py-3 pl-6 pr-3">
                      <div className="flex items-center gap-3">
                        {renderThumbnail(item)}
                        {/* A div, not a p: a rich-text value renders its own
                          div, and a div inside a p is invalid HTML that
                          breaks hydration (2026-09-18). */}
                        <div>
                          <strong>
                            {renderFieldValue(NAME_FIELD, item.name, t)}
                          </strong>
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
                        {renderRowActions(item)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {isEmpty && (
              <EmptyState
                title={t("common.list.filteredTitle")}
                description={t("common.list.filteredDescription")}
                action={<ResetButton />}
              />
            )}
            {/* The phone-viewport fallback (TD-113): the table above is
              `md:table`/`hidden` below that, so without this the admin lists
              showed nothing but pagination under 768px. Built from the same
              `listConfig` columns as the table — name, the domain's first two
              columns, edit and delete — not a hand-written card, so it can't
              drift from what the table shows. */}
            <ul
              data-testid="entity-list-mobile"
              className="divide-y divide-rule md:hidden"
            >
              {items?.map((item) => (
                <li
                  key={item.id as number}
                  className="flex items-center justify-between gap-3 py-4"
                >
                  {renderThumbnail(item)}
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-ink">
                      {renderFieldValue(NAME_FIELD, item.name, t)}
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
                      <div
                        key={column.fieldKey}
                        className="truncate text-ink-muted"
                      >
                        <span className="font-medium">
                          {t(column.labelKey)}:
                        </span>{" "}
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
                    {renderRowActions(item)}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </ResolvedRecordLinks>
  );
}
