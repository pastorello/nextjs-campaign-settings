import { Suspense } from "react";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import ListPagination from "@/app/features/records/list/ListPagination";
import { TableSkeleton } from "@/app/features/records/list/skeletons";
import EntityList from "@/app/features/records/list/EntityList";
import DhSubclassForm from "@/app/features/daggerheart/subclasses/DhSubclassForm";
import type DhSubclass from "@/app/lib/definitions/interfaces/daggerheart/DhSubclass";
import PageType from "@/app/lib/definitions/types/PageType";
import AdminListHeader from "@/app/features/records/list/AdminListHeader";
import { getDhSubclassesCount } from "@/app/lib/data/dhSubclasses/getDhSubclassesCount";
import PageHeader from "@/app/components/typography/PageHeader";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("dhSubclasses.page");
  return { title: t("title") };
}

// The class filter (SPEC-021 §5.5) is the class column's header filter,
// resolved from `dhSubclassMeta.classId`'s option table like any other.
export default async function Page(props: {
  params: Promise<{ system: string }>;
  searchParams?: Promise<{
    query?: string;
    page?: string;
  }>;
}) {
  const { system } = await props.params;
  const t = await getTranslations("dhSubclasses.page");
  const tCommon = await getTranslations("common.list");
  const searchParams = await props.searchParams;
  const itemCount = await getDhSubclassesCount(searchParams ?? {});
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
        newItemHref="subclasses/new"
        newItemLabel={t("newItemButton")}
      />
      <Suspense
        key={query + currentPage}
        fallback={<TableSkeleton pageType={PageType.DhSubclass} />}
      >
        <EntityList
          newItemHref="subclasses/new"
          system={system}
          pageType={PageType.DhSubclass}
          searchParams={props.searchParams}
          editForm={(record: DhSubclass, optionBundle) => (
            <DhSubclassForm formData={record} optionBundle={optionBundle} />
          )}
        />
      </Suspense>
      <div className="mt-5 flex w-full justify-center">
        <ListPagination totalPages={itemCount.filteredPages} />
      </div>
    </div>
  );
}
