import PageType from "@/app/lib/definitions/types/PageType";
import type { ExportDomain } from "@/app/lib/utils/export/exportManifest";
import { LOCATED_DOMAINS } from "@/app/lib/utils/export/archiveExtras";
import type ArchiveProblem from "./ArchiveProblem";
import { relationFields } from "./importRelations";
import type {
  ImportLandmark,
  ImportPlace,
  ImportRecord,
} from "./importRowSchemas";

export interface ArchiveRows {
  records: Record<PageType, ImportRecord[]>;
  places: ImportPlace[];
  landmarks: ImportLandmark[];
}

const at = (domain: string, id: number, field: string) =>
  `data/${domain}.json › id ${id} › ${field}`;

/**
 * Every relation between the archive's rows points at a row of the archive
 * (SPEC-033 T5, §5 Import step 4): a page field's ids, an NPC's or deity's
 * place and landmark, a place's parent, a landmark's place. A relation to an
 * id the file does not hold refuses the import — remapped, it would point at
 * nothing, or at someone else's row. Also refused: a place tree with a cycle
 * (no order could create it), and a record whose landmark is not in its
 * place (ADR-0010's `zoneId := poi.zoneId`), or one image named by two rows
 * (T6), or places whose root is not one region, which on an empty install
 * would be a world the app cannot open (TD-176). Pure; the dry run reports what this finds, and the write checks
 * again before writing.
 */
export default function checkArchiveRelations(
  rows: ArchiveRows
): ArchiveProblem[] {
  const problems: ArchiveProblem[] = [];
  const ids = new Map<ExportDomain, Set<number>>();
  for (const pageType of Object.values(PageType)) {
    ids.set(pageType, new Set(rows.records[pageType].map(({ id }) => id)));
  }
  ids.set("places", new Set(rows.places.map(({ id }) => id)));
  ids.set("landmarks", new Set(rows.landmarks.map(({ id }) => id)));
  const has = (domain: ExportDomain, id: unknown) =>
    typeof id === "number" && ids.get(domain)!.has(id);
  const missing = (entry: string, target: ExportDomain, id: unknown) =>
    problems.push({
      entry,
      code: "missingReference",
      detail: `${target} ${String(id)}`,
    });

  const landmarkPlace = new Map(
    rows.landmarks.map(({ id, zoneId }) => [id, zoneId])
  );

  for (const pageType of Object.values(PageType)) {
    const relations = relationFields(pageType);
    for (const record of rows.records[pageType]) {
      for (const { key, target, many } of relations) {
        const value = record.fields[key];
        const values = many ? (Array.isArray(value) ? value : []) : [value];
        for (const id of values) {
          if (id === null || id === undefined) continue;
          if (!has(target, id))
            missing(at(pageType, record.id, key), target, id);
        }
      }
      if (!LOCATED_DOMAINS.has(pageType)) continue;
      const { zoneId, poiId } = record.extras;
      if (zoneId !== null && !has("places", zoneId)) {
        missing(at(pageType, record.id, "zoneId"), "places", zoneId);
      }
      if (poiId !== null && !has("landmarks", poiId)) {
        missing(at(pageType, record.id, "poiId"), "landmarks", poiId);
      } else if (
        typeof poiId === "number" &&
        landmarkPlace.get(poiId) !== zoneId
      ) {
        problems.push({
          entry: at(pageType, record.id, "poiId"),
          code: "locationMismatch",
        });
      }
    }
  }

  const parentOf = new Map(
    rows.places.map(({ id, parentId }) => [id, parentId])
  );
  for (const place of rows.places) {
    if (place.parentId !== null && !has("places", place.parentId)) {
      missing(at("places", place.id, "parentId"), "places", place.parentId);
    }
  }
  // No root at all is a cycle or a missing parent, each reported on its own;
  // an archive with no places has no world to open.
  const [root, ...otherRoots] = rows.places.filter(
    ({ parentId }) => parentId === null
  );
  if (root !== undefined && root.kind !== "region") {
    problems.push({
      entry: at("places", root.id, "kind"),
      code: "rootNotRegion",
      detail: root.kind,
    });
  }
  for (const other of otherRoots) {
    problems.push({
      entry: at("places", other.id, "parentId"),
      code: "severalRoots",
      detail: other.title,
    });
  }
  for (const landmark of rows.landmarks) {
    if (!has("places", landmark.zoneId)) {
      missing(
        at("landmarks", landmark.id, "zoneId"),
        "places",
        landmark.zoneId
      );
    }
  }

  // An image belongs to one record (`imageId` is unique): a second user
  // could not be written.
  const imageUsers = new Map<number, string>();
  const claimImage = (imageId: unknown, entry: string) => {
    if (typeof imageId !== "number") return;
    const first = imageUsers.get(imageId);
    if (first === undefined) imageUsers.set(imageId, entry);
    else problems.push({ entry, code: "sharedImage", detail: first });
  };
  for (const pageType of Object.values(PageType)) {
    for (const record of rows.records[pageType]) {
      claimImage(record.fields.imageId, at(pageType, record.id, "imageId"));
    }
  }
  for (const place of rows.places) {
    claimImage(place.imageId, at("places", place.id, "imageId"));
  }

  // A cycle: walking up from a place comes back to it.
  for (const place of rows.places) {
    const seen = new Set<number>();
    let current: number | null | undefined = place.id;
    while (current !== null && current !== undefined && !seen.has(current)) {
      seen.add(current);
      current = parentOf.get(current);
    }
    if (current !== null && current !== undefined && current === place.id) {
      problems.push({
        entry: at("places", place.id, "parentId"),
        code: "placeCycle",
      });
    }
  }

  return problems;
}
