import { z } from "zod";

import pagesConfig from "@/app/lib/config/pagesConfig";
import PageType from "@/app/lib/definitions/types/PageType";
import GameSystem, { GAME_SYSTEMS } from "@/app/lib/definitions/GameSystem";

/**
 * The version of the archive's format (SPEC-033 §5.2). Raised whenever a
 * change to the archive would make an older reader misread it — a renamed
 * key, a new required file — and never for an addition an older reader can
 * safely ignore. A reader refuses a file whose version is above its own
 * (§5 edge cases: "a file exported by a newer app version").
 *
 * It stands in for the spec's "app version": the app has no release
 * version (`package.json` carries none), and what a reader needs to know is
 * whether it understands the file, which is exactly this number.
 */
export const EXPORT_FORMAT_VERSION = 1;

const PAGE_TYPES = Object.values(PageType);

/**
 * Every `data/<domain>.json` an archive holds: each metadata domain, plus
 * places and landmarks, which are edited on the map rather than through a
 * page of their own (SPEC-033 §5.5).
 */
export const EXPORT_DOMAINS = [
  ...PAGE_TYPES,
  "places",
  "landmarks",
] as ExportDomain[] as [ExportDomain, ...ExportDomain[]];

export type ExportDomain = PageType | "places" | "landmarks";

/**
 * Why an archive carries `NOTICE.md` (SPEC-033 §5.6): it holds records of a
 * 5e SRD catalogue (spells, magic items, treasures — the catalogues SRD text
 * would come from), or records the DM marked as SRD references.
 */
export const NOTICE_REASONS = ["dnd5eCatalogue", "srdReference"] as const;

export type NoticeReason = (typeof NOTICE_REASONS)[number];

/**
 * `manifest.json`, as written and as read back. The reader (T4) parses an
 * uploaded manifest with this schema before trusting anything else in the
 * archive; a count is the number of records in `data/<domain>.json`, every
 * domain listed, an empty one as `0` (§5 edge cases). `notice` says why
 * `NOTICE.md` is there (empty: it is not); `missingImages` names the image
 * files the export could not find on disk, whose records travel without
 * them.
 */
export const exportManifestSchema = z.object({
  formatVersion: z.number().int().positive(),
  exportedAt: z.iso.datetime(),
  systems: z.array(z.enum(GAME_SYSTEMS)),
  counts: z.record(z.enum(EXPORT_DOMAINS), z.number().int().nonnegative()),
  notice: z.array(z.enum(NOTICE_REASONS)),
  missingImages: z.array(z.string()),
});

export type ExportManifest = z.infer<typeof exportManifestSchema>;

export interface ManifestInput {
  exportedAt: Date;
  /** Records per domain; a domain left out counts as empty. */
  counts: Partial<Record<ExportDomain, number>>;
  notice?: readonly NoticeReason[];
  missingImages?: readonly string[];
}

/**
 * The manifest of an export (SPEC-033 T2). `systems` lists the game systems
 * whose catalogues have at least one record, in the app's own order; a page
 * shared by every system (NPCs, deities, factions) names none, so a setting
 * of only shared records lists no system.
 */
export default function buildManifest({
  exportedAt,
  counts,
  notice = [],
  missingImages = [],
}: ManifestInput): ExportManifest {
  const allCounts = Object.fromEntries(
    EXPORT_DOMAINS.map((domain) => [domain, counts[domain] ?? 0])
  ) as Record<ExportDomain, number>;

  const present = new Set<GameSystem>();
  for (const pageType of PAGE_TYPES) {
    const system = pagesConfig[pageType].system;
    if (system !== undefined && allCounts[pageType] > 0) present.add(system);
  }

  return {
    formatVersion: EXPORT_FORMAT_VERSION,
    exportedAt: exportedAt.toISOString(),
    systems: GAME_SYSTEMS.filter((system) => present.has(system)),
    counts: allCounts,
    notice: NOTICE_REASONS.filter((reason) => notice.includes(reason)),
    missingImages: [...missingImages],
  };
}

export type ManifestReadResult =
  | { ok: true; manifest: ExportManifest }
  | { ok: false; reason: "invalid"; issues: string[] }
  | { ok: false; reason: "newerVersion"; formatVersion: number };

/**
 * An uploaded `manifest.json`, already parsed as JSON, checked before
 * anything else in the archive is read (SPEC-033 §5 Import step 3): a
 * manifest of a format newer than this app's is refused with the version it
 * needs, and one that does not match the schema is refused with what is
 * wrong. The version is checked first, so a newer format with a changed
 * shape still says "newer", not "invalid".
 */
export function readManifest(input: unknown): ManifestReadResult {
  const version = z
    .object({ formatVersion: z.number().int().positive() })
    .safeParse(input);
  if (version.success && version.data.formatVersion > EXPORT_FORMAT_VERSION) {
    return {
      ok: false,
      reason: "newerVersion",
      formatVersion: version.data.formatVersion,
    };
  }
  const parsed = exportManifestSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      reason: "invalid",
      issues: parsed.error.issues.map(
        (issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`
      ),
    };
  }
  return { ok: true, manifest: parsed.data };
}
