import "server-only";

import PageType from "@/app/lib/definitions/types/PageType";
import type ListItem from "@/app/lib/definitions/interfaces/ListItem";
import type DerivedPlacement from "@/app/lib/definitions/interfaces/maps/DerivedPlacement";
import type OptionBundle from "@/app/lib/definitions/types/OptionBundle";
import type { SearchParamsInput } from "@/app/lib/data/validateParams";
import fetchListItems from "@/app/lib/data/lists/fetchListItems";
import fetchOptionBundle from "@/app/lib/data/options/fetchOptionBundle";
import fetchDerivedAncestry from "@/app/lib/data/maps/fetchDerivedAncestry";
import { toDerivedPlacements } from "@/app/modules/maps/lib/utils/deriveEntityAncestry";

export interface EntityListData {
  items: ListItem[];
  /** NPCs and deities only: where each row is, by id. */
  placements: Record<number, DerivedPlacement> | null;
  optionBundle: OptionBundle | undefined;
}

/**
 * The admin list's rows, their placements and the option bundle its cells,
 * filters and edit form share (SPEC-006 §7). A row's `location` is attached
 * after the fetch because the result schema strips undeclared keys; it
 * reads the same derived ancestry as the public cards (TD-77).
 */
export default async function loadEntityList(
  pageType: PageType,
  params: SearchParamsInput,
  unknownLocation: string
): Promise<EntityListData> {
  const items = await fetchListItems(pageType, params);
  let placements: Record<number, DerivedPlacement> | null = null;
  if (pageType === PageType.Npc || pageType === PageType.Deity) {
    const linkedType = pageType === PageType.Npc ? "npc" : "deity";
    placements = toDerivedPlacements(await fetchDerivedAncestry(linkedType));
    for (const item of items) {
      item.location = placements[item.id as number]?.place ?? unknownLocation;
    }
  }
  const optionBundle = await fetchOptionBundle(pageType);
  return { items, placements, optionBundle };
}
