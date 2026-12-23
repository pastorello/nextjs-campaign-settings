import { Suspense } from "react";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import ListPagination from "@/app/features/records/list/ListPagination";
import { TableSkeleton } from "@/app/features/records/list/skeletons";
import EntityList from "@/app/features/records/list/EntityList";
import DhDomainForm from "@/app/features/daggerheart/domains/DhDomainForm";
import type DhDomain from "@/app/lib/definitions/interfaces/daggerheart/DhDomain";
import PageType from "@/app/lib/definitions/types/PageType";
import AdminListHeader from "@/app/features/records/list/AdminListHeader";
import { getDhDomainsCount } from "@/app/lib/data/dhDomains/getDhDomainsCount";
import PageHeader from "@/app/components/typography/PageHeader";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("dhDomains.page");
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
  const t = await getTranslations("dhDomains.page");
  const tCommon = await getTranslations("common.list");
  const searchParams = await props.searchParams;
  const itemCount = await getDhDomainsCount(searchParams ?? {});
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
        newItemHref="domains/new"
        newItemLabel={t("newItemButton")}
      />
      <Suspense
        key={query + currentPage}
        fallback={<TableSkeleton pageType={PageType.DhDomain} />}
      >
        <EntityList
          newItemHref="domains/new"
          system={system}
          pageType={PageType.DhDomain}
          searchParams={props.searchParams}
          editForm={(record: DhDomain) => <DhDomainForm formData={record} />}
        />
      </Suspense>
      <div className="mt-5 flex w-full justify-center">
        <ListPagination totalPages={itemCount.filteredPages} />
      </div>
    </div>
  );
}
