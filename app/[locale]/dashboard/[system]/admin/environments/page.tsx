import { Suspense } from "react";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import ListPagination from "@/app/features/records/list/ListPagination";
import { TableSkeleton } from "@/app/features/records/list/skeletons";
import EntityList from "@/app/features/records/list/EntityList";
import DhEnvironmentForm from "@/app/features/daggerheart/environments/DhEnvironmentForm";
import type DhEnvironment from "@/app/lib/definitions/interfaces/daggerheart/DhEnvironment";
import PageType from "@/app/lib/definitions/types/PageType";
import AdminListHeader from "@/app/features/records/list/AdminListHeader";
import { getDhEnvironmentsCount } from "@/app/lib/data/dhEnvironments/getDhEnvironmentsCount";
import PageHeader from "@/app/components/typography/PageHeader";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("dhEnvironments.page");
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
  const t = await getTranslations("dhEnvironments.page");
  const tCommon = await getTranslations("common.list");
  const searchParams = await props.searchParams;
  const itemCount = await getDhEnvironmentsCount(searchParams ?? {});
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
        newItemHref="environments/new"
        newItemLabel={t("newItemButton")}
      />
      <Suspense
        key={query + currentPage}
        fallback={<TableSkeleton pageType={PageType.DhEnvironment} />}
      >
        <EntityList
          newItemHref="environments/new"
          system={system}
          pageType={PageType.DhEnvironment}
          searchParams={props.searchParams}
          editForm={(record: DhEnvironment, optionBundle) => (
            <DhEnvironmentForm formData={record} optionBundle={optionBundle} />
          )}
        />
      </Suspense>
      <div className="mt-5 flex w-full justify-center">
        <ListPagination totalPages={itemCount.filteredPages} />
      </div>
    </div>
  );
}
