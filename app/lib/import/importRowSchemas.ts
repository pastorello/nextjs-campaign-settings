import { z } from "zod";

import PageType from "@/app/lib/definitions/types/PageType";
import GridScale from "@/app/lib/definitions/enums/geography/GridScale";
import zoneMeta from "@/app/lib/config/geography/zoneMeta";
import zoneGridMeta from "@/app/lib/config/geography/zoneGridMeta";
import { NAVIGABLE_PLACE_KINDS } from "@/app/modules/maps/constants/place-kinds";
import { POI_CATEGORIES } from "@/app/modules/maps/constants/poi-categories";
import type { POICategory } from "@/app/modules/maps/types/poi";
import { buildCreateSchema } from "@/app/lib/data/validation/buildEntitySchema";
import { footprintSchema } from "@/app/lib/data/validation/footprintSchema";
import { fieldMeta } from "@/app/lib/config/pageMetaFields";
import exportFields from "@/app/lib/utils/export/exportFields";
import {
  INLINE_COLLECTIONS,
  LOCATED_DOMAINS,
} from "@/app/lib/utils/export/archiveExtras";

/** An id of the archive's own: names a row inside the file, nothing more. */
const archiveId = z.number().int().positive();
const archiveRef = archiveId.nullable();

/** A stored file's key: a bare file name, never a path. */
export const bareFileName = z
  .string()
  .regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/, "not a bare file name");

const point = z.tuple([z.number().finite(), z.number().finite()]);
const coordinate = z.number().finite().nullable();

/**
 * One record of `data/<domain>.json`, as the import trusts it (SPEC-033 §5
 * Import step 3). Its page fields go through **the form's own validator**
 * (`buildCreateSchema`), so a row is held to exactly what the create form
 * accepts and comes out sanitised and coerced the same way; an empty field,
 * `null` in the file, is read as its declared default first, as the app
 * reads an empty column.
 * Then what the page does not hold: the archive id, an NPC's or deity's
 * location, and each inline collection through its meta's validators.
 */
export function parseRecordRow(pageType: PageType, row: unknown) {
  const record = z.record(z.string(), z.unknown()).safeParse(row);
  if (!record.success) return record;
  const input = record.data;

  // An empty field is `null` in the file; read it as the app reads an empty
  // column (`buildResultSchema`): its declared default, then validated.
  const pageInput = Object.fromEntries(
    exportFields(pageType)
      .filter((key) => key !== "id")
      .map((key): [string, unknown] => [
        key,
        input[key] ?? (fieldMeta[key]?.defaultValue as unknown),
      ])
      .filter(([, value]) => value !== undefined)
  );

  const extras: Record<string, z.ZodType> = { id: archiveId };
  if (LOCATED_DOMAINS.has(pageType)) {
    extras.zoneId = archiveRef;
    extras.poiId = archiveRef;
  }
  for (const { key, validators } of INLINE_COLLECTIONS[pageType] ?? []) {
    extras[key] = z.array(z.object(validators));
  }

  const page = buildCreateSchema(pageType).safeParse(pageInput);
  const rest = z.object(extras).safeParse(input);
  if (!page.success) return page;
  if (!rest.success) return rest;
  return {
    success: true as const,
    data: {
      id: rest.data.id as number,
      fields: page.data as Record<string, unknown>,
      extras: rest.data as Record<string, unknown>,
    },
  };
}

export type ImportRecord = {
  id: number;
  fields: Record<string, unknown>;
  extras: Record<string, unknown>;
};

/** A place (`zone`) of `data/places.json`, by the map's own validators. */
export const placeRowSchema = z.object({
  id: archiveId,
  title: zoneMeta.title.validator,
  description: zoneMeta.description.validator,
  kind: z.enum(NAVIGABLE_PLACE_KINDS),
  parentId: archiveRef,
  lat: coordinate,
  lng: coordinate,
  footprint: footprintSchema.nullable(),
  mapImage: bareFileName.nullable(),
  mapBounds: z.tuple([point, point]).nullable(),
  mapInitialView: point.nullable(),
  mapInitialZoom: z.number().int().nullable(),
  gridColumns: zoneGridMeta.gridColumns.validator.nullable(),
  gridScale: z.enum(GridScale).nullable(),
  imageId: archiveRef,
  // SPEC-043 — absent from an archive written before it, which imports the
  // place with no aliases.
  searchAliases: zoneMeta.searchAliases.validator,
});

const categoryIds = POI_CATEGORIES.map((c) => c.id) as [
  POICategory,
  ...POICategory[],
];

/** A landmark (`poi`) of `data/landmarks.json`. */
export const landmarkRowSchema = z.object({
  id: archiveId,
  title: zoneMeta.title.validator,
  description: zoneMeta.description.validator,
  category: z.enum(categoryIds),
  zoneId: archiveId,
  lat: coordinate,
  lng: coordinate,
});

/** One entry of `data/images.json`: which file is which record image. */
export const imageRowSchema = z.object({
  id: archiveId,
  file: z.string().regex(/^images\/records\/[A-Za-z0-9][A-Za-z0-9._-]*$/),
  mimeType: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

export type ImportPlace = z.infer<typeof placeRowSchema>;
export type ImportLandmark = z.infer<typeof landmarkRowSchema>;
export type ImportImage = z.infer<typeof imageRowSchema>;

/** A data file's envelope: `{ domain, records }`, the domain its own. */
export const dataFileSchema = (domain: string) =>
  z.object({ domain: z.literal(domain), records: z.array(z.unknown()) });
