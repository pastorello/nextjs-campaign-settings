import "server-only";

import prisma from "@/app/lib/connections/prisma";
import requireDm from "@/app/lib/auth/requireDm";
import PageType from "@/app/lib/definitions/types/PageType";
import ListItem from "@/app/lib/definitions/interfaces/ListItem";
import OptionBundle from "@/app/lib/definitions/types/OptionBundle";
import SettingData, {
  TableRow,
} from "@/app/lib/definitions/interfaces/export/SettingData";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";
import fetchAllListItems from "@/app/lib/data/export/fetchAllListItems";
import fetchOptionBundle from "@/app/lib/data/options/fetchOptionBundle";
import {
  INLINE_COLLECTIONS,
  LANDMARK_FIELDS,
  LOCATION_FIELDS,
  PLACE_FIELDS,
} from "@/app/lib/utils/export/archiveExtras";

const PAGE_TYPES = Object.values(PageType);

/**
 * A direct query of this file, its failure wrapped like every reader's
 * (TD-25). The list readers it also calls wrap their own; wrapping their
 * error again would hide an unreachable database behind a query error.
 */
async function query<T>(operation: string, run: () => Promise<T>) {
  try {
    return await run();
  } catch (error) {
    throw toDatabaseError(`exporting the setting: ${operation}`, error);
  }
}

const select = (fields: readonly string[]) =>
  Object.fromEntries(fields.map((field) => [field, true]));

/** Rows grouped by their parent's id, each group in `position` order. */
function groupBy(rows: TableRow[], parentKey: string) {
  const groups = new Map<number, TableRow[]>();
  for (const row of rows) {
    const parent = row[parentKey] as number;
    groups.set(parent, [...(groups.get(parent) ?? []), row]);
  }
  return groups;
}

/** An inline collection's rows, keyed by their parent, as its meta lists. */
async function readCollection(
  pageType: PageType,
  key: string,
  fields: string[]
): Promise<Map<number, TableRow[]>> {
  const args = (parentKey: string) => ({
    select: { ...select(fields), [parentKey]: true },
    orderBy: [
      { [parentKey]: "asc" as const },
      { position: "asc" as const },
      { id: "asc" as const },
    ],
  });
  const read = async (
    parentKey: string,
    find: (query: ReturnType<typeof args>) => Promise<TableRow[]>
  ) =>
    groupBy(
      await query(`${pageType} ${key}`, () => find(args(parentKey))),
      parentKey
    );

  switch (`${pageType}.${key}`) {
    case `${PageType.DhClass}.features`:
      return read("classId", (q) => prisma.dhClassFeature.findMany(q));
    case `${PageType.DhSubclass}.features`:
      return read("subclassId", (q) => prisma.dhSubclassFeature.findMany(q));
    case `${PageType.DhAdversary}.experiences`:
      return read("adversaryId", (q) =>
        prisma.dhAdversaryExperience.findMany(q)
      );
    case `${PageType.DhAdversary}.features`:
      return read("adversaryId", (q) => prisma.dhAdversaryFeature.findMany(q));
    case `${PageType.DhEnvironment}.features`:
      return read("environmentId", (q) =>
        prisma.dhEnvironmentFeature.findMany(q)
      );
  }
  throw new Error(`fetchSettingData: no reader for ${pageType}.${key}`);
}

/** Strips the parent key a collection row was grouped by. */
const onlyFields = (row: TableRow, fields: string[]) =>
  Object.fromEntries(fields.map((field) => [field, row[field] ?? null]));

/**
 * The NPCs' and deities' locations, which the list rows do not carry:
 * `zoneId`/`poiId` are set on the map, not in a form (ADR-0010).
 */
async function readLocations(pageType: PageType) {
  const args = { select: { id: true, ...select(LOCATION_FIELDS) } };
  const rows: TableRow[] = await query(`${pageType} locations`, () =>
    pageType === PageType.Npc
      ? prisma.npc.findMany(args)
      : prisma.deities.findMany(args)
  );
  return new Map(rows.map((row) => [row.id as number, row]));
}

async function attachExtras(pageType: PageType, records: ListItem[]) {
  if (pageType === PageType.Npc || pageType === PageType.Deity) {
    const locations = await readLocations(pageType);
    for (const record of records) {
      const location = locations.get(record.id as number);
      for (const field of LOCATION_FIELDS) {
        record[field] = location?.[field] ?? null;
      }
    }
  }
  for (const { key, fields } of INLINE_COLLECTIONS[pageType] ?? []) {
    const groups = await readCollection(pageType, key, fields);
    for (const record of records) {
      record[key] = (groups.get(record.id as number) ?? []).map((row) =>
        onlyFields(row, fields)
      );
    }
  }
}

/**
 * Everything the setting archive holds (SPEC-033 T3), read for the DM:
 * every domain through its list's own reader (`fetchAllListItems`, as the
 * Markdown export does), with each record's location and inline collections
 * attached; every place and landmark; and the record images the rows name.
 * Campaign material, users and reveals are not read at all (§3).
 *
 * DM only, checked here as well as by the route: the places, landmarks and
 * locations are read straight from their tables, with no reveal filter, so
 * a player must never reach this. The list readers then return every
 * record, DM-only fields included.
 */
export default async function fetchSettingData(): Promise<SettingData> {
  await requireDm();
  const domainEntries = await Promise.all(
    PAGE_TYPES.map(async (pageType) => {
      const records = await fetchAllListItems(pageType, {});
      await attachExtras(pageType, records);
      return [pageType, records] as const;
    })
  );
  const bundleEntries = await Promise.all(
    PAGE_TYPES.map(
      async (pageType) => [pageType, await fetchOptionBundle(pageType)] as const
    )
  );

  const [places, landmarks] = await Promise.all([
    query("places", () =>
      prisma.zone.findMany({
        select: select(PLACE_FIELDS),
        orderBy: { id: "asc" },
      })
    ),
    query("landmarks", () =>
      prisma.poi.findMany({
        select: select(LANDMARK_FIELDS),
        orderBy: { id: "asc" },
      })
    ),
  ]);

  const domains = Object.fromEntries(domainEntries) as Record<
    PageType,
    ListItem[]
  >;
  const imageIds = new Set<number>();
  for (const row of [...Object.values(domains).flat(), ...places]) {
    const imageId = row.imageId;
    if (typeof imageId === "number") imageIds.add(imageId);
  }
  const images = await query("record images", () =>
    prisma.recordImage.findMany({
      where: { id: { in: [...imageIds] } },
      select: {
        id: true,
        displayKey: true,
        mimeType: true,
        width: true,
        height: true,
      },
      orderBy: { id: "asc" },
    })
  );

  return {
    domains,
    places,
    landmarks,
    images,
    bundles: Object.fromEntries(bundleEntries) as Record<
      PageType,
      OptionBundle
    >,
  };
}
