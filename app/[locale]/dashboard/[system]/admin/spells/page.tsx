import { Suspense } from "react";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import ListPagination from "@/app/features/records/list/ListPagination";
import { TableSkeleton } from "@/app/features/records/list/skeletons";
import AdminListHeader from "@/app/features/records/list/AdminListHeader";
import { getSpellsCount } from "@/app/lib/data/spells/getSpellsCount";
import EntityList from "@/app/features/records/list/EntityList";
import SpellForm from "@/app/features/spells/SpellForm";
import type Spell from "@/app/lib/definitions/interfaces/spells/Spell";
import PageType from "@/app/lib/definitions/types/PageType";
import PageHeader from "@/app/components/typography/PageHeader";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("spells.page");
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
  const t = await getTranslations("spells.page");
  const tCommon = await getTranslations("common.list");
  const searchParams = await props.searchParams;
  const itemCount = await getSpellsCount(searchParams ?? {});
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
        newItemHref="spells/new"
        newItemLabel={t("newItemButton")}
      />
      <Suspense
        key={query + currentPage}
        fallback={<TableSkeleton pageType={PageType.Spell} />}
      >
        <EntityList
          newItemHref="spells/new"
          system={system}
          pageType={PageType.Spell}
          searchParams={searchParams}
          editForm={(record: Spell) => <SpellForm formData={record} />}
        />
      </Suspense>
      <div className="mt-5 flex w-full justify-center">
        <ListPagination totalPages={itemCount.filteredPages} />
      </div>
    </div>
  );
}
