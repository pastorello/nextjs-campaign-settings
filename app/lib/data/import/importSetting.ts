"use server";

import prisma from "@/app/lib/connections/prisma";
import requireDm from "@/app/lib/auth/requireDm";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";
import {
  revalidateDashboard,
  type DashboardDomain,
} from "@/app/lib/utils/revalidateDashboard";
import archiveLimits from "@/app/lib/import/archiveLimits";
import type ArchiveProblem from "@/app/lib/import/ArchiveProblem";
import readSettingArchive from "@/app/lib/import/readSettingArchive";
import summarizeArchive, {
  type ImportSummary,
} from "@/app/lib/import/summarizeArchive";
import defaultRecordImageStore from "@/app/lib/storage/defaultRecordImageStore";
import defaultMapImageStore from "@/app/lib/storage/defaultMapImageStore";
import writeSetting from "./writeSetting";
import storeArchiveImages, { discardArchiveImages } from "./storeArchiveImages";

const STORES = { record: defaultRecordImageStore, map: defaultMapImageStore };

export type ImportSettingResult =
  | { ok: true; summary: ImportSummary }
  | { ok: false; problems: ArchiveProblem[] };

/**
 * Generous on purpose: a transaction that times out rolls back whole and
 * costs nothing but a retry. Timed on a realistic setting in T6 (§9, Risks);
 * SPEC-032's copy transactions were bounded the same way.
 */
const TRANSACTION_TIMEOUT_MS = 120_000;

/** The pages an import changes, to re-render after it. */
const PAGES: DashboardDomain[] = [
  "geography",
  "world",
  "npc",
  "deities",
  "factions",
  "spells",
  "magicitems",
  "treasures",
  "domains",
  "domain-cards",
  "admin/classes",
  "admin/subclasses",
  "ancestries",
  "communities",
  "adversaries",
  "environments",
  "weapons",
  "armor",
  "loot",
];

/**
 * Imports a setting archive (SPEC-033 T5, §5 Import step 2), DM only, once
 * the DM has confirmed the dry run (`previewSettingImport`). The archive is
 * read and validated again — nothing the dry run returned is trusted — and
 * written in **one transaction**: any failure leaves the database exactly as
 * it was. Records are always created, never matched (§9, answer 8).
 *
 * If the install already has a world, the archive's root is created under
 * it, unpositioned, so the app keeps its one root.
 */
export default async function importSetting(
  formData: FormData
): Promise<ImportSettingResult> {
  await requireDm();

  const file = formData.get("archive");
  if (!(file instanceof Blob) || file.size === 0) {
    return { ok: false, problems: [{ entry: "(archive)", code: "notAZip" }] };
  }
  if (file.size > archiveLimits.maxArchiveBytes) {
    return {
      ok: false,
      problems: [
        {
          entry: "(archive)",
          code: "archiveTooLarge",
          detail: String(archiveLimits.maxArchiveBytes),
        },
      ],
    };
  }

  const read = readSettingArchive(new Uint8Array(await file.arrayBuffer()));
  if (!read.ok) return read;
  const { archive } = read;

  // Files are not transactional: stored first, deleted again if the
  // transaction rolls back, so a failed import leaves no orphan.
  const images = await storeArchiveImages(archive, STORES);
  try {
    await prisma.$transaction(
      async (tx) => {
        const root = await tx.zone.findFirst({
          where: { kind: "region", parentId: null },
          select: { id: true },
          orderBy: { id: "asc" },
        });
        await writeSetting(tx, archive, {
          existingRootId: root?.id ?? null,
          images,
        });
      },
      { timeout: TRANSACTION_TIMEOUT_MS, maxWait: 10_000 }
    );
  } catch (error) {
    await discardArchiveImages(images, STORES);
    throw toDatabaseError("importing a setting", error);
  }

  for (const page of PAGES) revalidateDashboard(page);
  const summary = summarizeArchive(archive, {});
  return {
    ok: true,
    summary: {
      ...summary,
      missingImages: [...summary.missingImages, ...images.rejected],
    },
  };
}
