import type { ZodType } from "zod";

import PageType from "@/app/lib/definitions/types/PageType";
import ControlType from "@/app/lib/definitions/types/ControlType";
import dhClassFeatureMeta from "@/app/lib/config/daggerheart/dhClassFeatureMeta";
import dhSubclassFeatureMeta from "@/app/lib/config/daggerheart/dhSubclassFeatureMeta";
import {
  dhAdversaryExperienceMeta,
  dhAdversaryFeatureMeta,
  dhEnvironmentFeatureMeta,
} from "@/app/lib/config/daggerheart/dhStatBlockRowMetas";

/**
 * An ordered collection of rows edited inline on its parent's page
 * (ADR-0011): not a page field, so `toRecordJson` does not see it, but part
 * of the record all the same. Its columns are the keys of the meta that
 * declares them, so a column added there is exported with no change here.
 */
export interface InlineCollection {
  /** The key the rows are written under in the parent's archive row. */
  key: string;
  /** The row's columns, from its meta. */
  fields: string[];
  /** Each column's validator, from the same meta: what an import checks. */
  validators: Record<string, ZodType>;
  /** The formatted-text columns, whose record links an import rewrites. */
  richText: string[];
}

const collection = (
  key: string,
  meta: Record<string, { validator: ZodType; controlType: ControlType }>
): InlineCollection => ({
  key,
  fields: Object.keys(meta),
  validators: Object.fromEntries(
    Object.entries(meta).map(([field, { validator }]) => [field, validator])
  ),
  richText: Object.entries(meta)
    .filter(([, { controlType }]) => controlType === ControlType.RichText)
    .map(([field]) => field),
});

/**
 * Every inline collection of every domain (SPEC-033 T3). A new one fails
 * `archiveExtras.test.ts`, which compares this with the schema's child
 * tables, until it is listed here.
 */
export const INLINE_COLLECTIONS: Partial<Record<PageType, InlineCollection[]>> =
  {
    [PageType.DhClass]: [collection("features", dhClassFeatureMeta)],
    [PageType.DhSubclass]: [collection("features", dhSubclassFeatureMeta)],
    [PageType.DhAdversary]: [
      collection("experiences", dhAdversaryExperienceMeta),
      collection("features", dhAdversaryFeatureMeta),
    ],
    [PageType.DhEnvironment]: [
      collection("features", dhEnvironmentFeatureMeta),
    ],
  };

/**
 * Where an NPC or a deity is (SPEC-008, ADR-0010): two foreign keys that are
 * not page fields — the location is set from the map's assignment modal —
 * but are relations the import must remap (SPEC-033 §5 Import step 4).
 */
export const LOCATION_FIELDS = ["zoneId", "poiId"] as const;

export const LOCATED_DOMAINS: ReadonlySet<PageType> = new Set([
  PageType.Npc,
  PageType.Deity,
]);

/**
 * The keys an archive row carries beyond its page's fields, in the order
 * they are written: the location, then each inline collection.
 */
export function archiveExtraKeys(pageType: PageType): string[] {
  return [
    ...(LOCATED_DOMAINS.has(pageType) ? LOCATION_FIELDS : []),
    ...(INLINE_COLLECTIONS[pageType] ?? []).map(({ key }) => key),
  ];
}

/**
 * A place (`zone`) and a landmark (`poi`) as archive rows. Places are not a
 * metadata domain (they are edited on the map, SPEC-009/016), so their
 * columns are listed here: everything that describes the place, its tree
 * and its maps; never timestamps or reveals.
 */
export const PLACE_FIELDS = [
  "id",
  "title",
  "description",
  "kind",
  "parentId",
  "lat",
  "lng",
  "footprint",
  "mapImage",
  "mapBounds",
  "mapInitialView",
  "mapInitialZoom",
  "gridColumns",
  "gridScale",
  "imageId",
  "searchAliases",
] as const;

export const LANDMARK_FIELDS = [
  "id",
  "title",
  "description",
  "category",
  "zoneId",
  "lat",
  "lng",
] as const;
