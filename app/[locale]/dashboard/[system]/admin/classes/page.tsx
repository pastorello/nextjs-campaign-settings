import { Suspense } from "react";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import ListPagination from "@/app/features/records/list/ListPagination";
import { TableSkeleton } from "@/app/features/records/list/skeletons";
import EntityList from "@/app/features/records/list/EntityList";
import DhClassForm from "@/app/features/daggerheart/classes/DhClassForm";
import type DhClass from "@/app/lib/definitions/interfaces/daggerheart/DhClass";
import PageType from "@/app/lib/definitions/types/PageType";
import AdminListHeader from "@/app/features/records/list/AdminListHeader";
import { getDhClassesCount } from "@/app/lib/data/dhClasses/getDhClassesCount";
import PageHeader from "@/app/components/typography/PageHeader";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("dhClasses.page");
  return { title: t("title") };
}

export default async function Page(props: {
  params: Promise<{ system: string }>;
  searchParams?: Promise<{
    query?: string;
    page?: string;
  }>;
}) {
  const { system } = await props.params;
  const t = await getTranslations("dhClasses.page");
  const tCommon = await getTranslations("common.list");
  const searchParams = await props.searchParams;
  const itemCount = await getDhClassesCount(searchParams ?? {});
  const query = searchParams?.query || "";
  const currentPage = Number(searchParams?.page) || 1;

  return (
    <div className="w-full">
      <PageHeader>{t("title")}</PageHeader>
      <AdminListHeader
        searchPlaceholder={t("searchPlaceholder")}
        countText={tCommon("count", {
          filtered: itemCount.filtered,
          total: itemCount.total,
          item: itemCount.filtered === 1 ? t("itemSingular") : t("itemPlural"),
        })}
        newItemHref="classes/new"
        newItemLabel={t("newItemButton")}
      />
      <Suspense
        key={query + currentPage}
        fallback={<TableSkeleton pageType={PageType.DhClass} />}
      >
        <EntityList
          newItemHref="classes/new"
          system={system}
          pageType={PageType.DhClass}
          searchParams={props.searchParams}
          editForm={(record: DhClass, optionBundle) => (
            <DhClassForm formData={record} optionBundle={optionBundle} />
          )}
        />
      </Suspense>
      <div className="mt-5 flex w-full justify-center">
        <ListPagination totalPages={itemCount.filteredPages} />
      </div>
    </div>
  );
}
