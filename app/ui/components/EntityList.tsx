import { getLocale, getTranslations } from "next-intl/server";
import {
  ArrowDownTrayIcon,
  PencilSquareIcon,
} from "@heroicons/react/24/outline";

import renderFieldValue from "@/app/lib/utils/data/renderFieldValue";
import listConfig from "@/app/lib/config/listConfig";
import pagesConfig from "@/app/lib/config/pagesConfig";
import isArrayEmpty from "@/app/lib/utils/validators/isArrayEmpty";
import ListItem from "@/app/lib/definitions/interfaces/ListItem";
import PageType from "@/app/lib/definitions/types/PageType";
import { SearchParamsInput } from "@/app/lib/data/validateParams";
import fetchListItems from "@/app/lib/data/lists/fetchListItems";
import fetchOptionBundle from "@/app/lib/data/options/fetchOptionBundle";
import exportHref from "@/app/lib/utils/export/exportHref";

import fetchDerivedAncestry from "@/app/lib/data/maps/fetchDerivedAncestry";
import { toDerivedPlacements } from "@/app/modules/maps/lib/utils/deriveEntityAncestry";
import type DerivedPlacement from "@/app/lib/definitions/interfaces/maps/DerivedPlacement";

import SortableHeader from "../buttons/SortableHeader";
import DeleteButton from "../buttons/DeleteButton";
import ModalButton from "../buttons/ModalButton";
import BaseButton from "../buttons/BaseButton";
import ButtonSize from "../buttons/BaseButton/ButtonSize";
import ButtonVariant from "../buttons/BaseButton/ButtonVariant";
import AssignLocationButton from "../buttons/AssignLocationButton";
import LocationFilterControl from "./LocationFilterControl";
import ResolvedRecordLinks from "../richText/ResolvedRecordLinks";
import RecordThumbnail from "./RecordThumbnail";
import type RecordImageKeys from "@/app/lib/definitions/interfaces/images/RecordImageKeys";
import richTextValuesOf from "@/app/lib/utils/richText/richTextValuesOf";

const NAME_FIELD = "name";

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

export default async function EntityList(props: {
  pageType: PageType;
  /** The route's game system: record links resolve within it (SPEC-019). */
  system: string;
  searchParams?: SearchParamsInput | undefined;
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

  // The desktop table's action cell. Icon buttons rather than labelled ones
  // (TD-118) — the accessible name still carries the item's own name
  // (TD-136), which is what the e2e suite matches row buttons by. The
  // phone-viewport stacked row below (TD-113) repeats the edit/delete pair
  // but deliberately leaves out AssignLocationButton, per that item's scope
  // (name, the domain's first two columns, edit and delete) — and so does
  // the Markdown export (SPEC-033 T1), which the list-wide export above the
  // table still offers on a phone.
  const renderRowActions = (item: ListItem) => (
    <>
      {placements &&
        (props.pageType === PageType.Npc ||
          props.pageType === PageType.Deity) && (
          <AssignLocationButton
            pageType={props.pageType}
            entityId={item.id as number}
            currentZoneId={placements[item.id as number]?.zoneId ?? null}
            currentPoiId={placements[item.id as number]?.poiId ?? null}
            currentLocationLabel={
              placements[item.id as number]?.place ??
              t("common.location.unknown")
            }
          />
        )}
      <ModalButton
        buttonLabel={t("common.table.edit")}
        ariaLabel={t("common.table.editItem", {
          name: item.name as string,
        })}
        modalTitle={t(config.editModalTitleKey)}
        modalContent={config.modalContent}
        componentProps={{ formData: item }}
        optionBundle={optionBundle}
        buttonVariant={ButtonVariant.secondary}
        icon={<PencilSquareIcon className="h-4 w-4" aria-hidden="true" />}
      />
      <BaseButton
        to={exportHref(props.pageType, locale, { id: String(item.id) })}
        download
        size={ButtonSize.small}
        variant={ButtonVariant.secondary}
        ariaLabel={t("common.table.exportItem", {
          name: item.name as string,
        })}
      >
        <ArrowDownTrayIcon className="h-4 w-4" aria-hidden="true" />
      </BaseButton>
      <DeleteButton
        pageName={item.name as string}
        pageId={item.id as number}
        pageType={props.pageType}
      />
    </>
  );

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
        {!isArrayEmpty(items) && (
          // Every page of the list under its current filter (SPEC-033 T1).
          <div className="mb-2 flex justify-end">
            <BaseButton
              to={exportHref(props.pageType, locale, listParams)}
              download
              size={ButtonSize.small}
              variant={ButtonVariant.secondary}
            >
              <ArrowDownTrayIcon className="mr-1 h-4 w-4" aria-hidden="true" />
              {t("common.table.exportList")}
            </BaseButton>
          </div>
        )}
        <div className="block min-w-full align-middle md:inline-block">
          {/* SPEC-035 §5.4: a flat raised panel, not a featured `Card` (lists
              stay flat), with the header in Cinzel over an accent rule and
              zebra rows on `surface-alt`. */}
          <div className="rounded-lg border border-rule bg-surface-raised p-2 md:pt-0">
            {isArrayEmpty(items) && <p>{t(config.emptyMessageKey)}</p>}
            <table
              data-testid="entity-list-table"
              className="hidden min-w-full text-ink md:table"
            >
              <thead className="border-b-2 border-accent text-left font-display text-[13px] font-medium uppercase tracking-[.08em] text-ink-muted">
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
                      <td key={column.fieldKey} className="px-3 py-3">
                        {renderFieldValue(
                          column.fieldKey,
                          item[column.fieldKey],
                          t,
                          optionBundle
                        )}
                      </td>
                    ))}
                    <td className="whitespace-nowrap py-3 pl-6 pr-3">
                      <div className="flex justify-end gap-3">
                        {renderRowActions(item)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
                  <div className="flex shrink-0 items-center gap-3">
                    <ModalButton
                      buttonLabel={t("common.table.edit")}
                      ariaLabel={t("common.table.editItem", {
                        name: item.name as string,
                      })}
                      modalTitle={t(config.editModalTitleKey)}
                      modalContent={config.modalContent}
                      componentProps={{ formData: item }}
                      optionBundle={optionBundle}
                      buttonVariant={ButtonVariant.secondary}
                      icon={
                        <PencilSquareIcon
                          className="h-4 w-4"
                          aria-hidden="true"
                        />
                      }
                    />
                    <DeleteButton
                      pageName={item.name as string}
                      pageId={item.id as number}
                      pageType={props.pageType}
                    />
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
