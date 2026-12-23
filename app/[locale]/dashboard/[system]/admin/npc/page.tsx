import { Suspense } from "react";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import ListPagination from "@/app/features/records/list/ListPagination";
import { TableSkeleton } from "@/app/features/records/list/skeletons";
import AdminListHeader from "@/app/features/records/list/AdminListHeader";
import { getNpcCount } from "@/app/lib/data/npc/getNpcCount";
import EntityList from "@/app/features/records/list/EntityList";
import NpcForm from "@/app/features/npc/NpcForm";
import type NpcItem from "@/app/lib/definitions/interfaces/npc/NpcItem";
import PageType from "@/app/lib/definitions/types/PageType";
import PageHeader from "@/app/components/typography/PageHeader";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("npc.page");
  return { title: t("adminTitle") };
}

export default async function Page(props: {
  params: Promise<{ system: string }>;
  searchParams?: Promise<{
    query?: string;
    page?: string;
  }>;
}) {
  const { system } = await props.params;
  const t = await getTranslations("npc.page");
  const tCommon = await getTranslations("common.list");
  const searchParams = await props.searchParams;
  const itemCount = await getNpcCount(searchParams ?? {});
  const query = searchParams?.query || "";
  const currentPage = Number(searchParams?.page) || 1;

  return (
    <div className="w-full">
      <PageHeader>{t("adminTitle")}</PageHeader>
      <AdminListHeader
        searchPlaceholder={t("searchPlaceholder")}
        countText={tCommon("count", {
          filtered: itemCount.filtered,
          total: itemCount.total,
          item: itemCount.filtered === 1 ? t("itemSingular") : t("itemPlural"),
        })}
        newItemHref="npc/new"
        newItemLabel={t("newItemButton")}
      />
      <Suspense
        key={query + currentPage}
        fallback={<TableSkeleton pageType={PageType.Npc} />}
      >
        <EntityList
          newItemHref="npc/new"
          system={system}
          pageType={PageType.Npc}
          searchParams={props.searchParams}
          editForm={(record: NpcItem, optionBundle) => (
            <NpcForm formData={record} optionBundle={optionBundle} />
          )}
        />
      </Suspense>
      <div className="mt-5 flex w-full justify-center">
        <ListPagination totalPages={itemCount.filteredPages} />
      </div>
    </div>
  );
}
