import type { Prisma } from "@/generated/prisma/client";
import PageType from "@/app/lib/definitions/types/PageType";
import ControlType from "@/app/lib/definitions/types/ControlType";
import { fieldMeta } from "@/app/lib/config/pageMetaFields";
import exportFields from "@/app/lib/utils/export/exportFields";
import type { ExportDomain } from "@/app/lib/utils/export/exportManifest";
import {
  INLINE_COLLECTIONS,
  LOCATED_DOMAINS,
} from "@/app/lib/utils/export/archiveExtras";
import { remapRecordLinks } from "@/app/lib/utils/richText/sanitizeRichText";
import { RECORD_ID_ATTRIBUTE } from "@/app/lib/utils/richText/richTextAllowlist";
import toStoredSpellcastTrait from "@/app/lib/data/dhSubclasses/toStoredSpellcastTrait";
import type { SettingArchive } from "@/app/lib/import/readSettingArchive";
import type { ImportRecord } from "@/app/lib/import/importRowSchemas";
import {
  LINK_DOMAIN_TARGETS,
  relationFields,
} from "@/app/lib/import/importRelations";
import { aliasesWithoutName } from "@/app/lib/data/validation/withSearchAliasesResolved";
import IMPORT_ORDER, { placesByDepth } from "@/app/lib/import/importOrder";
import type { StoredArchiveImages } from "./storeArchiveImages";

type Tx = Prisma.TransactionClient;
type Data = Record<string, unknown>;
type Created = Promise<{ id: number }>;

/**
 * Each domain's create and update. The data was validated by the domain's
 * create schema (`parseRecordRow`) and its keys are the columns, so one
 * assertion per table stands in for re-stating every column — the create
 * actions' own field lists, which an import must not drift from, are what
 * the round-trip test (T6) compares against.
 */
const CREATE: Record<PageType, (tx: Tx, data: Data) => Created> = {
  [PageType.Spell]: (tx, data) =>
    tx.spells.create({
      data: data as Prisma.spellsUncheckedCreateInput,
      select: { id: true },
    }),
  [PageType.MagicItem]: (tx, data) =>
    tx.magicitems.create({
      data: data as Prisma.magicitemsUncheckedCreateInput,
      select: { id: true },
    }),
  [PageType.Npc]: (tx, data) =>
    tx.npc.create({
      data: data as Prisma.npcUncheckedCreateInput,
      select: { id: true },
    }),
  [PageType.Deity]: (tx, data) =>
    tx.deities.create({
      data: data as Prisma.deitiesUncheckedCreateInput,
      select: { id: true },
    }),
  [PageType.Faction]: (tx, data) =>
    tx.faction.create({
      data: data as Prisma.factionUncheckedCreateInput,
      select: { id: true },
    }),
  [PageType.Treasure]: (tx, data) =>
    tx.treasure.create({
      data: data as Prisma.treasureUncheckedCreateInput,
      select: { id: true },
    }),
  [PageType.DhDomain]: (tx, data) =>
    tx.dhDomain.create({
      data: data as Prisma.dhDomainUncheckedCreateInput,
      select: { id: true },
    }),
  [PageType.DhDomainCard]: (tx, data) =>
    tx.dhDomainCard.create({
      data: data as Prisma.dhDomainCardUncheckedCreateInput,
      select: { id: true },
    }),
  [PageType.DhClass]: (tx, data) =>
    tx.dhClass.create({
      data: data as Prisma.dhClassUncheckedCreateInput,
      select: { id: true },
    }),
  [PageType.DhSubclass]: (tx, data) =>
    tx.dhSubclass.create({
      data: data as Prisma.dhSubclassUncheckedCreateInput,
      select: { id: true },
    }),
  [PageType.DhAncestry]: (tx, data) =>
    tx.dhAncestry.create({
      data: data as Prisma.dhAncestryUncheckedCreateInput,
      select: { id: true },
    }),
  [PageType.DhCommunity]: (tx, data) =>
    tx.dhCommunity.create({
      data: data as Prisma.dhCommunityUncheckedCreateInput,
      select: { id: true },
    }),
  [PageType.DhAdversary]: (tx, data) =>
    tx.dhAdversary.create({
      data: data as Prisma.dhAdversaryUncheckedCreateInput,
      select: { id: true },
    }),
  [PageType.DhEnvironment]: (tx, data) =>
    tx.dhEnvironment.create({
      data: data as Prisma.dhEnvironmentUncheckedCreateInput,
      select: { id: true },
    }),
  [PageType.DhWeapon]: (tx, data) =>
    tx.dhWeapon.create({
      data: data as Prisma.dhWeaponUncheckedCreateInput,
      select: { id: true },
    }),
  [PageType.DhArmor]: (tx, data) =>
    tx.dhArmor.create({
      data: data as Prisma.dhArmorUncheckedCreateInput,
      select: { id: true },
    }),
  [PageType.DhLoot]: (tx, data) =>
    tx.dhLoot.create({
      data: data as Prisma.dhLootUncheckedCreateInput,
      select: { id: true },
    }),
};

const UPDATE: Record<
  ExportDomain,
  (tx: Tx, id: number, data: Data) => Promise<unknown>
> = {
  [PageType.Spell]: (tx, id, data) => tx.spells.update({ where: { id }, data }),
  [PageType.MagicItem]: (tx, id, data) =>
    tx.magicitems.update({ where: { id }, data }),
  [PageType.Npc]: (tx, id, data) => tx.npc.update({ where: { id }, data }),
  [PageType.Deity]: (tx, id, data) =>
    tx.deities.update({ where: { id }, data }),
  [PageType.Faction]: (tx, id, data) =>
    tx.faction.update({ where: { id }, data }),
  [PageType.Treasure]: (tx, id, data) =>
    tx.treasure.update({ where: { id }, data }),
  [PageType.DhDomain]: (tx, id, data) =>
    tx.dhDomain.update({ where: { id }, data }),
  [PageType.DhDomainCard]: (tx, id, data) =>
    tx.dhDomainCard.update({ where: { id }, data }),
  [PageType.DhClass]: (tx, id, data) =>
    tx.dhClass.update({ where: { id }, data }),
  [PageType.DhSubclass]: (tx, id, data) =>
    tx.dhSubclass.update({ where: { id }, data }),
  [PageType.DhAncestry]: (tx, id, data) =>
    tx.dhAncestry.update({ where: { id }, data }),
  [PageType.DhCommunity]: (tx, id, data) =>
    tx.dhCommunity.update({ where: { id }, data }),
  [PageType.DhAdversary]: (tx, id, data) =>
    tx.dhAdversary.update({ where: { id }, data }),
  [PageType.DhEnvironment]: (tx, id, data) =>
    tx.dhEnvironment.update({ where: { id }, data }),
  [PageType.DhWeapon]: (tx, id, data) =>
    tx.dhWeapon.update({ where: { id }, data }),
  [PageType.DhArmor]: (tx, id, data) =>
    tx.dhArmor.update({ where: { id }, data }),
  [PageType.DhLoot]: (tx, id, data) =>
    tx.dhLoot.update({ where: { id }, data }),
  places: (tx, id, data) => tx.zone.update({ where: { id }, data }),
  landmarks: (tx, id, data) => tx.poi.update({ where: { id }, data }),
};

/** Where each inline collection's rows go, and the column naming the owner. */
const CREATE_ROWS: Record<
  string,
  { owner: string; create: (tx: Tx, rows: Data[]) => Promise<unknown> }
> = {
  [`${PageType.DhClass}.features`]: {
    owner: "classId",
    create: (tx, rows) =>
      tx.dhClassFeature.createMany({
        data: rows as Prisma.dhClassFeatureCreateManyInput[],
      }),
  },
  [`${PageType.DhSubclass}.features`]: {
    owner: "subclassId",
    create: (tx, rows) =>
      tx.dhSubclassFeature.createMany({
        data: rows as Prisma.dhSubclassFeatureCreateManyInput[],
      }),
  },
  [`${PageType.DhAdversary}.experiences`]: {
    owner: "adversaryId",
    create: (tx, rows) =>
      tx.dhAdversaryExperience.createMany({
        data: rows as Prisma.dhAdversaryExperienceCreateManyInput[],
      }),
  },
  [`${PageType.DhAdversary}.features`]: {
    owner: "adversaryId",
    create: (tx, rows) =>
      tx.dhAdversaryFeature.createMany({
        data: rows as Prisma.dhAdversaryFeatureCreateManyInput[],
      }),
  },
  [`${PageType.DhEnvironment}.features`]: {
    owner: "environmentId",
    create: (tx, rows) =>
      tx.dhEnvironmentFeature.createMany({
        data: rows as Prisma.dhEnvironmentFeatureCreateManyInput[],
      }),
  },
};

/**
 * The many-to-many fields, written through their relation rather than as a
 * column — as `createDhCommunity` and `createDhEnvironment` write them.
 */
const MANY_RELATIONS: Record<string, (ids: number[]) => Data> = {
  communityPlaceIds: (ids) => ({
    places: { connect: ids.map((id) => ({ id })) },
  }),
  communityFactionIds: (ids) => ({
    factions: { connect: ids.map((id) => ({ id })) },
  }),
  environmentPlaceIds: (ids) => ({
    places: { connect: ids.map((id) => ({ id })) },
  }),
  environmentAdversaryIds: (ids) => ({
    adversaries: {
      create: [...new Set(ids)].map((adversaryId) => ({ adversaryId })),
    },
  }),
};

/** Fields that never travel into the new rows. */
const NOT_WRITTEN = new Set(["imageId", "revealedTo", "revealedToDnd5e"]);

/** Old id → new id, per domain: the remap table (§5 Import step 4). */
export type IdMaps = Map<ExportDomain, Map<number, number>>;

export interface WriteSettingOptions {
  /**
   * The install's existing root place, if it has one: the archive's root is
   * created under it, unpositioned, rather than as a second root the app
   * could not show.
   */
  existingRootId: number | null;
  /**
   * The archive's images, already through the upload pipelines
   * (`storeArchiveImages`): a record's or place's image gets a new
   * `recordImage` row from its stored keys, a place's map its new key. An
   * image not here — missing, refused — leaves the field empty.
   */
  images?: Pick<StoredArchiveImages, "records" | "maps">;
}

const hasLinks = (value: unknown): value is string =>
  typeof value === "string" && value.includes(RECORD_ID_ATTRIBUTE);

const richTextKeys = (pageType: PageType) =>
  exportFields(pageType).filter(
    (key) => fieldMeta[key]?.controlType === ControlType.RichText
  );

/**
 * Writes a read archive's records into the database (SPEC-033 T5, §5 Import
 * steps 2, 4 and 5), inside the caller's transaction, and returns the remap
 * table. Always creates, never matches or overwrites; every relation goes
 * through the remap table, in dependency order: places by depth, landmarks,
 * then `IMPORT_ORDER`. A second pass, once every row exists, creates the
 * inline collections and rewrites the record links inside formatted text
 * to the new ids — a link to a record that is not in the file becomes its
 * plain text. Images were stored before the transaction (T6); here each
 * gets its `recordImage` row, and each map its new key.
 *
 * Assumes `checkArchiveRelations` passed: every id it remaps is in the
 * table, so a lookup that misses is a bug, and throws, rolling back.
 */
export default async function writeSetting(
  tx: Tx,
  archive: SettingArchive,
  { existingRootId, images }: WriteSettingOptions
): Promise<IdMaps> {
  const maps: IdMaps = new Map();
  const mapOf = (domain: ExportDomain) => {
    let map = maps.get(domain);
    if (map === undefined) {
      map = new Map();
      maps.set(domain, map);
    }
    return map;
  };
  const remap = (domain: ExportDomain, id: number): number => {
    const next = mapOf(domain).get(id);
    if (next === undefined) {
      throw new Error(`writeSetting: ${domain} ${id} has not been created`);
    }
    return next;
  };

  /** A new `recordImage` row for an archive image id, if it was stored. */
  const imageFor = async (oldId: unknown): Promise<number | null> => {
    const image =
      typeof oldId === "number" ? images?.records.get(oldId) : undefined;
    if (image === undefined) return null;
    const { id } = await tx.recordImage.create({
      data: image,
      select: { id: true },
    });
    return id;
  };

  // --- Pass 1: every row, in dependency order -----------------------------
  for (const place of placesByDepth(archive.places)) {
    const isRoot = place.parentId === null;
    const underExisting = isRoot && existingRootId !== null;
    const { id } = await tx.zone.create({
      data: {
        title: place.title,
        description: place.description ?? null,
        // Normalised by the row schema; the title is dropped and none is
        // `null` here, as `updateZoneDetails` writes them (SPEC-043).
        searchAliases: aliasesWithoutName(
          place.searchAliases ?? "",
          place.title
        ),
        kind: place.kind,
        parentId: isRoot ? existingRootId : remap("places", place.parentId!),
        // A root moved under the existing world arrives unpositioned on
        // its new parent's map, for the DM to place.
        lat: underExisting ? null : place.lat,
        lng: underExisting ? null : place.lng,
        ...(!underExisting &&
          place.footprint !== null && { footprint: place.footprint }),
        ...(place.mapBounds !== null && { mapBounds: place.mapBounds }),
        ...(place.mapInitialView !== null && {
          mapInitialView: place.mapInitialView,
        }),
        mapInitialZoom: place.mapInitialZoom,
        gridColumns: place.gridColumns,
        gridScale: place.gridScale,
        imageId: await imageFor(place.imageId),
        mapImage:
          place.mapImage === null
            ? null
            : (images?.maps.get(place.mapImage) ?? null),
      },
      select: { id: true },
    });
    mapOf("places").set(place.id, id);
  }
  for (const landmark of archive.landmarks) {
    const { id } = await tx.poi.create({
      data: {
        title: landmark.title,
        description: landmark.description ?? null,
        category: landmark.category,
        zoneId: remap("places", landmark.zoneId),
        lat: landmark.lat,
        lng: landmark.lng,
      },
      select: { id: true },
    });
    mapOf("landmarks").set(landmark.id, id);
  }
  for (const pageType of IMPORT_ORDER) {
    for (const record of archive.records[pageType]) {
      const data = recordData(pageType, record, remap);
      const imageId = await imageFor(record.fields.imageId);
      if (imageId !== null) data.imageId = imageId;
      const { id } = await CREATE[pageType](tx, data);
      mapOf(pageType).set(record.id, id);
    }
  }

  // --- Pass 2: inline rows, and record links pointed at the new ids ------
  const relink = (html: string) =>
    remapRecordLinks(html, (domain, oldId) => {
      return mapOf(LINK_DOMAIN_TARGETS[domain]).get(oldId) ?? null;
    });

  for (const pageType of IMPORT_ORDER) {
    const keys = richTextKeys(pageType);
    for (const record of archive.records[pageType]) {
      const newId = remap(pageType, record.id);
      const changed: Data = {};
      for (const key of keys) {
        const value = record.fields[key];
        if (hasLinks(value)) changed[key] = relink(value);
      }
      if (Object.keys(changed).length > 0) {
        await UPDATE[pageType](tx, newId, changed);
      }

      for (const { key, fields, richText } of INLINE_COLLECTIONS[pageType] ??
        []) {
        const rows = (record.extras[key] as Data[] | undefined) ?? [];
        if (rows.length === 0) continue;
        const target = CREATE_ROWS[`${pageType}.${key}`]!;
        await target.create(
          tx,
          rows.map((row) => ({
            ...Object.fromEntries(
              fields.map((field) => {
                const value = row[field];
                return [
                  field,
                  richText.includes(field) && hasLinks(value)
                    ? relink(value)
                    : value,
                ];
              })
            ),
            [target.owner]: newId,
          }))
        );
      }
    }
  }
  for (const place of archive.places) {
    if (hasLinks(place.description)) {
      await UPDATE.places(tx, remap("places", place.id), {
        description: relink(place.description),
      });
    }
  }
  for (const landmark of archive.landmarks) {
    if (hasLinks(landmark.description)) {
      await UPDATE.landmarks(tx, remap("landmarks", landmark.id), {
        description: relink(landmark.description),
      });
    }
  }

  return maps;
}

/**
 * A record's create data: its validated fields as columns, each relation
 * through the remap table, the many-to-many ones as their relation writes.
 */
export function recordData(
  pageType: PageType,
  record: ImportRecord,
  remap: (domain: ExportDomain, id: number) => number
): Data {
  const data: Data = {};
  for (const [key, value] of Object.entries(record.fields)) {
    if (!NOT_WRITTEN.has(key)) data[key] = value;
  }
  for (const { key, target, many } of relationFields(pageType)) {
    const value = record.fields[key];
    delete data[key];
    if (many) {
      const ids = (Array.isArray(value) ? value : []).map((id) =>
        remap(target, id as number)
      );
      const write = MANY_RELATIONS[key];
      if (write === undefined) {
        throw new Error(`writeSetting: no write for ${pageType}.${key}`);
      }
      Object.assign(data, write(ids));
    } else {
      data[key] = typeof value === "number" ? remap(target, value) : null;
    }
  }
  if (LOCATED_DOMAINS.has(pageType)) {
    const { zoneId, poiId } = record.extras;
    data.zoneId = typeof zoneId === "number" ? remap("places", zoneId) : null;
    data.poiId = typeof poiId === "number" ? remap("landmarks", poiId) : null;
  }
  if (pageType === PageType.DhSubclass) {
    data.spellcastTrait = toStoredSpellcastTrait(
      data.spellcastTrait as string | undefined
    );
  }
  return data;
}
