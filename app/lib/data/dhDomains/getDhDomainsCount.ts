import "server-only";

import queryFields from "@/app/lib/config/queryFields";
import { hasSearchAliases } from "@/app/lib/config/pagesConfig";
import PageType from "@/app/lib/definitions/types/PageType";
import prisma from "../../connections/prisma";
import { getItemsCount, ItemCount } from "../getItemsCount";
import { SearchParamsInput } from "../validateParams";

export async function getDhDomainsCount(
  searchParams: SearchParamsInput
): Promise<ItemCount> {
  return getItemsCount(
    searchParams,
    queryFields[PageType.DhDomain],
    prisma.dhDomain,
    {
      searchAliases: hasSearchAliases(PageType.DhDomain),
    }
  );
}
