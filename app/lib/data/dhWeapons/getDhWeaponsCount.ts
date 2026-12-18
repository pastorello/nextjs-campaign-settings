import "server-only";

import queryFields from "@/app/lib/config/queryFields";
import { hasSearchAliases } from "@/app/lib/config/pagesConfig";
import PageType from "@/app/lib/definitions/types/PageType";
import prisma from "../../connections/prisma";
import { getItemsCount, ItemCount } from "../getItemsCount";
import { SearchParamsInput } from "../validateParams";

/** The weapon list's counts (SPEC-029 T2). */
export async function getDhWeaponsCount(
  searchParams: SearchParamsInput
): Promise<ItemCount> {
  return getItemsCount(
    searchParams,
    queryFields[PageType.DhWeapon],
    prisma.dhWeapon,
    {
      searchAliases: hasSearchAliases(PageType.DhWeapon),
    }
  );
}
