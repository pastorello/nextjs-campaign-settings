import "server-only";

import queryFields from "@/app/lib/config/queryFields";
import { hasSearchAliases } from "@/app/lib/config/pagesConfig";
import PageType from "@/app/lib/definitions/types/PageType";
import prisma from "../../connections/prisma";
import { getItemsCount, ItemCount } from "../getItemsCount";
import { SearchParamsInput } from "../validateParams";

export async function getDhSubclassesCount(
  searchParams: SearchParamsInput
): Promise<ItemCount> {
  return getItemsCount(
    searchParams,
    queryFields[PageType.DhSubclass],
    prisma.dhSubclass,
    {
      searchAliases: hasSearchAliases(PageType.DhSubclass),
    }
  );
}
