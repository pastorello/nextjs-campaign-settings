import { strToU8, zipSync, type Zippable } from "fflate";

import listConfig from "@/app/lib/config/listConfig";
import PageType from "@/app/lib/definitions/types/PageType";
import ListItem from "@/app/lib/definitions/interfaces/ListItem";
import SettingData, {
  TableRow,
} from "@/app/lib/definitions/interfaces/export/SettingData";
import buildManifest, {
  ExportDomain,
} from "@/app/lib/utils/export/exportManifest";
import toArchiveRow, {
  ArchiveRow,
  pickColumns,
} from "@/app/lib/utils/export/toArchiveRow";
import {
  LANDMARK_FIELDS,
  PLACE_FIELDS,
} from "@/app/lib/utils/export/archiveExtras";
import renderRecordMarkdown, {
  recordName,
} from "@/app/lib/utils/export/renderRecordMarkdown";
import renderPlaceMarkdown from "@/app/lib/utils/export/renderPlaceMarkdown";
import renderSettingNotice, {
  noticeReasons,
} from "@/app/lib/utils/export/settingNotice";
import { escapeInline } from "@/app/lib/utils/export/markdownText";
import slugify from "@/app/lib/utils/export/slugify";

type Translator = (key: string) => string;

/** Reads a stored image by its key; `null` when the file is gone. */
type ImageReader = (key: string) => Promise<Uint8Array | null>;

export interface SettingArchiveInput {
  data: SettingData;
  /** Writes the Markdown in the DM's locale. */
  t: Translator;
  exportedAt: Date;
  readRecordImage: ImageReader;
  readMapImage: ImageReader;
}

const PAGE_TYPES = Object.values(PageType);

const json = (value: unknown) => strToU8(`${JSON.stringify(value, null, 2)}\n`);

/**
 * File names for a domain's Markdown, one per record, unique within it: the
 * slug of the name, and for a second record of the same name the slug with
 * its id appended (§5 edge cases).
 */
function uniqueSlugs(
  rows: { id: unknown; name: string }[],
  fallback: string
): string[] {
  const taken = new Set<string>();
  return rows.map(({ id, name }) => {
    const base = slugify(name, `${fallback}-${String(id)}`);
    const slug = taken.has(base) ? `${base}-${String(id)}` : base;
    taken.add(slug);
    return slug;
  });
}

/**
 * The image files a set of rows names, as archive paths. A key that is not
 * a bare file name is never copied: it came from the database, but it is
 * about to become a path inside a zip someone else will open.
 */
const isBareName = (key: string) => /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(key);

/**
 * The whole setting as one zip (SPEC-033 T3, §5.2), in memory, written with
 * `fflate` (ADR-0024):
 *
 * - `manifest.json` — format version, date, systems, counts, notice reasons
 * - `data/<domain>.json` — every record's structured row, each domain and
 *   `places`/`landmarks`, plus `data/images.json` (which file is which
 *   record image)
 * - `markdown/<domain>/<slug>.md` and `markdown/index.md`
 * - `images/maps/<key>`, `images/records/<key>`
 * - `NOTICE.md`, when the setting calls for one
 *
 * Nothing in `data` describes campaign material, users or reveals: the rows
 * are built from page fields minus the reveal campaigns, and the reader
 * never loads the rest (§3).
 */
export default async function buildSettingArchive({
  data,
  t,
  exportedAt,
  readRecordImage,
  readMapImage,
}: SettingArchiveInput): Promise<Uint8Array> {
  const files: Zippable = {};
  const counts: Partial<Record<ExportDomain, number>> = {};
  const index: string[] = [`# ${escapeInline(t("common.export.indexTitle"))}`];
  const missingImages: string[] = [];

  // Every domain keeps its folder, an empty one too (§5 edge cases).
  for (const pageType of PAGE_TYPES) {
    const records = data.domains[pageType];
    counts[pageType] = records.length;
    files[`data/${pageType}.json`] = json({
      domain: pageType,
      records: records.map((record) => toArchiveRow(pageType, record)),
    });

    const title = t(`${listConfig[pageType].pageMessagesKey}.title`);
    const folder: Zippable = {};
    const slugs = uniqueSlugs(
      records.map((record) => ({ id: record.id, name: recordName(record) })),
      pageType
    );
    const links = records.map((record: ListItem, i) => {
      folder[`${slugs[i]}.md`] = strToU8(
        renderRecordMarkdown({
          pageType,
          record,
          t,
          bundle: data.bundles[pageType],
        })
      );
      return `- [${escapeInline(recordName(record))}](${pageType}/${slugs[i]}.md)`;
    });
    files[`markdown/${pageType}`] = folder;
    index.push(
      `## ${escapeInline(title)}`,
      links.length > 0
        ? links.join("\n")
        : escapeInline(t(listConfig[pageType].emptyMessageKey))
    );
  }

  // Places and landmarks: rows, and one Markdown page per place.
  counts.places = data.places.length;
  counts.landmarks = data.landmarks.length;
  files["data/places.json"] = json({
    domain: "places",
    records: data.places.map((row) => pickColumns(row, PLACE_FIELDS)),
  });
  files["data/landmarks.json"] = json({
    domain: "landmarks",
    records: data.landmarks.map((row) => pickColumns(row, LANDMARK_FIELDS)),
  });
  const placeTitle = (row: TableRow) =>
    typeof row.title === "string" ? row.title.trim() : "";
  const placeSlugs = uniqueSlugs(
    data.places.map((row) => ({ id: row.id, name: placeTitle(row) })),
    "place"
  );
  const byId = new Map(data.places.map((row) => [row.id, row]));
  const placesFolder: Zippable = {};
  const placeLinks = data.places.map((place, i) => {
    placesFolder[`${placeSlugs[i]}.md`] = strToU8(
      renderPlaceMarkdown({
        place,
        parent: byId.get(place.parentId),
        landmarks: data.landmarks.filter((poi) => poi.zoneId === place.id),
        t,
      })
    );
    return `- [${escapeInline(placeTitle(place))}](places/${placeSlugs[i]}.md)`;
  });
  files["markdown/places"] = placesFolder;
  index.push(
    `## ${escapeInline(t("common.export.places"))}`,
    placeLinks.length > 0
      ? placeLinks.join("\n")
      : escapeInline(t("common.export.empty"))
  );
  files["markdown/index.md"] = strToU8(`${index.join("\n\n")}\n`);

  // Images: the display version of each record image, each place's map.
  const imageEntries: ArchiveRow[] = [];
  const recordImages: Zippable = {};
  for (const image of data.images) {
    const path = `images/records/${image.displayKey}`;
    const bytes = isBareName(image.displayKey)
      ? await readRecordImage(image.displayKey)
      : null;
    if (bytes === null) {
      missingImages.push(path);
      continue;
    }
    recordImages[image.displayKey] = [bytes, { level: 0 }];
    imageEntries.push({
      id: image.id,
      file: path,
      mimeType: image.mimeType,
      width: image.width,
      height: image.height,
    });
  }
  files["images/records"] = recordImages;
  files["data/images.json"] = json({ domain: "images", records: imageEntries });

  const maps: Zippable = {};
  for (const place of data.places) {
    const key = place.mapImage;
    if (typeof key !== "string" || key === "" || key in maps) continue;
    const bytes = isBareName(key) ? await readMapImage(key) : null;
    if (bytes === null) {
      missingImages.push(`images/maps/${key}`);
      continue;
    }
    maps[key] = [bytes, { level: 0 }];
  }
  files["images/maps"] = maps;

  const notice = renderSettingNotice(data.domains);
  if (notice !== null) files["NOTICE.md"] = strToU8(notice);

  files["manifest.json"] = json(
    buildManifest({
      exportedAt,
      counts,
      notice: noticeReasons(data.domains),
      missingImages,
    })
  );

  return zipSync(files, { level: 6, mtime: exportedAt });
}
