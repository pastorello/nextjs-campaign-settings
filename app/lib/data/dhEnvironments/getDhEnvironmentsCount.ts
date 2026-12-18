import "server-only";

import queryFields from "@/app/lib/config/queryFields";
import { hasSearchAliases } from "@/app/lib/config/pagesConfig";
import PageType from "@/app/lib/definitions/types/PageType";
import prisma from "../../connections/prisma";
import { getItemsCount, ItemCount } from "../getItemsCount";
import { SearchParamsInput } from "../validateParams";
import buildDhEnvironmentWhere from "./buildDhEnvironmentWhere";

/** The environment list's counts (SPEC-028 T3), with its place filter. */
export async function getDhEnvironmentsCount(
  searchParams: SearchParamsInput
): Promise<ItemCount> {
  return getItemsCount(
    searchParams,
    queryFields[PageType.DhEnvironment],
    prisma.dhEnvironment,
    {
      applyWhere: (where) =>
        Promise.resolve(buildDhEnvironmentWhere(where) as typeof where),
      searchAliases: hasSearchAliases(PageType.DhEnvironment),
    }
  );
}
