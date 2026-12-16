import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import SearchParams from "@/app/lib/definitions/interfaces/pages/SearchParams";
import { Metadata } from "next";

import { LibrarySkeleton } from "@/app/ui/skeletons";
import { getSpellsCount } from "@/app/lib/data/spells/getSpellsCount";
import { ListPage } from "@/app/ui/containers/ListPage";
import EntityLibrary from "@/app/ui/components/EntityLibrary";
import PageType from "@/app/lib/definitions/types/PageType";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("spells.page");
  return { title: t("title") };
}

export default async function Page(props: {
  params: Promise<{ system: string }>;
  searchParams?: Promise<SearchParams>;
}) {
  const { system } = await props.params;
  // THROWAWAY (SPEC-034 T5 test): a 2 s delay that the Lighthouse job must fail on. Reverted before merge.
  await new Promise((resolve) => setTimeout(resolve, 2000));
  const t = await getTranslations("spells.page");
  const searchParams = await props.searchParams;
  const itemCount = await getSpellsCount(searchParams ?? {});

  return (
    <ListPage
      title={t("title")}
      searchPlaceholder={t("searchPlaceholder")}
      itemCount={itemCount}
      searchParams={searchParams}
      itemNamePlural={t("itemPlural")}
      itemNameSingular={t("itemSingular")}
      emptyTitle={t("emptyTitle")}
      emptyDescription={t("emptyDescription")}
    >
      <Suspense fallback={<LibrarySkeleton />}>
        <EntityLibrary
          system={system}
          pageType={PageType.Spell}
          searchParams={props.searchParams}
        />
      </Suspense>
    </ListPage>
  );
}
