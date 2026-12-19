import { DownloadIcon } from "lucide-react";
import type { ReactNode } from "react";
import { getLocale, getTranslations } from "next-intl/server";

import pagesConfig from "@/app/lib/config/pagesConfig";
import isArrayEmpty from "@/app/lib/utils/validators/isArrayEmpty";
import type ListItem from "@/app/lib/definitions/interfaces/ListItem";
import type PageType from "@/app/lib/definitions/types/PageType";
import type { SearchParamsInput } from "@/app/lib/data/validateParams";
import loadEntityList from "@/app/lib/data/lists/loadEntityList";
import type OptionBundle from "@/app/lib/definitions/types/OptionBundle";
import exportHref from "@/app/lib/utils/export/exportHref";
import type RecordImageKeys from "@/app/lib/definitions/interfaces/images/RecordImageKeys";
import richTextValuesOf from "@/app/lib/utils/richText/richTextValuesOf";
import featureTextsOf from "@/app/lib/utils/richText/featureTextsOf";
import { ResetButton } from "@/app/features/records/filters/ResetSearchButton";
import LocationFilterControl from "@/app/features/geography/LocationFilterControl";
import ResolvedRecordLinks from "@/app/features/richText/ResolvedRecordLinks";
import RecordThumbnail from "@/app/components/images/RecordThumbnail";
import { DownloadLink } from "@/app/components/buttons/DownloadLink";
import EmptyState from "@/app/components/feedback/EmptyState";
import EmptyEntityList from "./EmptyEntityList";
import EntityListCards from "./EntityListCards";
import EntityListRowActions from "./EntityListRowActions";
import EntityListTable from "./EntityListTable";

const NON_FILTER_PARAMS = new Set(["page", "sort"]);

function isFiltered(params: object): boolean {
  return Object.entries(params).some(
    ([key, value]) => !NON_FILTER_PARAMS.has(key) && Boolean(value)
  );
}

function thumbnailOf(item: ListItem) {
  return (
    <RecordThumbnail
      image={item.image as RecordImageKeys | null | undefined}
      name={item.name as string}
    />
  );
}

interface EntityListProps<T> {
  pageType: PageType;
  /** The route's game system: record links resolve within it (SPEC-019). */
  system: string;
  searchParams?: SearchParamsInput | undefined;
  /** The "new" route the empty state's "Crea il primo…" links to. */
  newItemHref?: string | undefined;
  /** The domain's form for one row, shown in the row's edit dialog. */
  editForm: (record: T, optionBundle: OptionBundle | undefined) => ReactNode;
}

/**
 * The admin list for any domain, driven by `listConfig` (TD-09). An async
 * server component that fetches its own rows, so the page's `<Suspense>`
 * streams it. Nothing at all is an empty section a DM fills from here;
 * nothing under a filter keeps the table, so its filters can change
 * (SPEC-037 §5.6).
 */
export default async function EntityList<T extends object>(
  props: EntityListProps<T>
) {
  const t = await getTranslations();
  const locale = await getLocale();
  const listParams = await (props.searchParams ?? {});
  const { items, placements, optionBundle } = await loadEntityList(
    props.pageType,
    listParams,
    t("common.location.unknown")
  );
  const isEmpty = isArrayEmpty(items);
  if (isEmpty && !isFiltered(listParams)) {
    return (
      <EmptyEntityList
        pageType={props.pageType}
        hasLocationFilter={placements !== null}
        newItemHref={props.newItemHref}
        t={t}
      />
    );
  }

  const hasImages = pagesConfig[props.pageType].fields.includes("imageId");
  const rows = {
    t,
    pageType: props.pageType,
    items,
    optionBundle,
    thumbnail: (item: ListItem) => hasImages && thumbnailOf(item),
    rowActions: (item: ListItem) => (
      <EntityListRowActions
        pageType={props.pageType}
        item={item}
        // A row is the domain's record; `fetchListItems` only types it by field name.
        editForm={props.editForm(item as T, optionBundle)}
        placements={placements}
        locale={locale}
        t={t}
      />
    ),
  };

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
          <div className="rounded-lg border border-rule bg-surface-raised p-2 md:pt-0">
            <EntityListTable {...rows} />
            {isEmpty && (
              <EmptyState
                title={t("common.list.filteredTitle")}
                description={t("common.list.filteredDescription")}
                action={<ResetButton />}
              />
            )}
            <EntityListCards {...rows} />
          </div>
        </div>
      </div>
    </ResolvedRecordLinks>
  );
}
