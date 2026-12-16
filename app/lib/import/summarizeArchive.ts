import PageType from "@/app/lib/definitions/types/PageType";
import type { ExportDomain } from "@/app/lib/utils/export/exportManifest";
import type { SettingArchive } from "./readSettingArchive";

/**
 * What an import would do (SPEC-033 §5 Import step 1), shown to the DM
 * before anything is written: how many records of each domain it creates,
 * the names the database already has (each will exist twice, §9 answer 8),
 * and the images the records will arrive without (§9 answer 10).
 */
export interface ImportSummary {
  counts: Record<ExportDomain, number>;
  collisions: Partial<Record<ExportDomain, string[]>>;
  missingImages: string[];
}

/** Every name in the archive, per domain: what collisions are looked up by. */
export function namesByDomain(
  archive: SettingArchive
): Record<ExportDomain, string[]> {
  const names = Object.fromEntries(
    Object.values(PageType).map((pageType) => [
      pageType,
      archive.records[pageType]
        .map((record) => record.fields.name)
        .filter((name): name is string => typeof name === "string"),
    ])
  ) as Record<ExportDomain, string[]>;
  names.places = archive.places.map((place) => place.title);
  names.landmarks = archive.landmarks.map((landmark) => landmark.title);
  return names;
}

export default function summarizeArchive(
  archive: SettingArchive,
  collisions: Partial<Record<ExportDomain, string[]>>
): ImportSummary {
  const counts = Object.fromEntries(
    Object.entries(namesByDomain(archive)).map(([domain, names]) => [
      domain,
      names.length,
    ])
  ) as Record<ExportDomain, number>;
  return { counts, collisions, missingImages: archive.missingImages };
}
