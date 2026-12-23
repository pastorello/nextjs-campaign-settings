import { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import SearchParams from "@/app/lib/definitions/interfaces/pages/SearchParams";
import { ResetButton } from "@/app/features/records/filters/ResetSearchButton";
import ListPagination from "@/app/features/records/list/ListPagination";
import Search from "@/app/features/records/filters/search";
import { ItemCount } from "@/app/lib/data/getItemsCount";
import PageHeader from "@/app/components/typography/PageHeader";
import EditToggle from "@/app/features/app-shell/EditToggle";
import EmptyState from "@/app/components/feedback/EmptyState";
import { ButtonLink } from "@/app/components/buttons/ButtonLink";

interface ListPageProps {
  title: string;
  searchPlaceholder: string;
  itemCount: ItemCount;
  itemNamePlural: string;
  itemNameSingular: string;
  /** The empty state's title and line when the section holds nothing. */
  emptyTitle: string;
  emptyDescription: string;
  searchParams?: SearchParams | undefined;
  newItemRoute?: string | undefined;
  children: ReactNode;
}

export const ListPage = async ({
  title,
  searchPlaceholder,
  itemCount,
  itemNamePlural,
  itemNameSingular,
  emptyTitle,
  emptyDescription,
  newItemRoute,
  children,
}: ListPageProps) => {
  const t = await getTranslations("common.list");

  return (
    <div className="w-full">
      <PageHeader actions={<EditToggle />}>{title}</PageHeader>
      {/* Wraps below `sm` so the search box keeps a usable width on a phone
          (TD-114), the same shape as `AdminListHeader`. */}
      {/* SPEC-037 §5.4: search, then the count with "Azzera filtri" as a
          link beside it; the filter groups follow in the list's own
          `FilterBar`. */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 md:mt-8 md:flex-nowrap">
        <div className="w-full sm:w-auto sm:flex-1">
          <Search placeholder={searchPlaceholder} />
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <div className="text-ink-muted" role="status">
            {t("count", {
              filtered: itemCount.filtered,
              total: itemCount.total,
              item:
                itemCount.filtered === 1 ? itemNameSingular : itemNamePlural,
            })}
          </div>
          <ResetButton />
        </div>
        {newItemRoute && (
          <ButtonLink href={`${newItemRoute}/new`}>
            {t("newItem", { item: itemNameSingular })}
          </ButtonLink>
        )}
      </div>
      {/* SPEC-037 §5.6: nothing to show is a titled state, not a blank
          grid — the section's own line when it holds nothing; when only
          the filters emptied it, the library (and its filter bar) stays
          and "Azzera filtri" follows. */}
      {itemCount.total === 0 ? (
        <div className="mt-6">
          <EmptyState title={emptyTitle} description={emptyDescription} />
        </div>
      ) : (
        children
      )}
      {itemCount.total > 0 && itemCount.filtered === 0 && (
        <div className="mt-6">
          <EmptyState
            title={t("filteredTitle")}
            description={t("filteredDescription")}
            action={<ResetButton />}
          />
        </div>
      )}
      <div className="mt-5 flex w-full justify-center">
        <ListPagination totalPages={itemCount.filteredPages} />
      </div>
    </div>
  );
};
