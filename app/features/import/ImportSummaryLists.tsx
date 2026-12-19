"use client";

import { useTranslations } from "next-intl";

import type { ImportSummary } from "@/app/lib/import/summarizeArchive";
import type { ExportDomain } from "@/app/lib/utils/export/exportManifest";

interface ImportSummaryListsProps {
  summary: ImportSummary;
  domainLabels: Record<ExportDomain, string>;
  /** After the import: no collisions to warn about, images "were" left out. */
  isDone: boolean;
}

/** The names that will exist twice, and the images left out. */
export default function ImportSummaryLists({
  summary,
  domainLabels,
  isDone,
}: ImportSummaryListsProps) {
  const t = useTranslations("common.import");
  const domains = Object.keys(domainLabels) as ExportDomain[];
  return (
    <>
      {!isDone && Object.keys(summary.collisions).length > 0 && (
        <section className="mt-4" aria-labelledby="import-collisions">
          <h3 id="import-collisions" className="font-semibold">
            {t("collisionsTitle")}
          </h3>
          <ul className="mt-1 list-disc pl-6">
            {domains.flatMap((domain) =>
              (summary.collisions[domain] ?? []).map((name) => (
                <li key={`${domain}-${name}`}>
                  {name}{" "}
                  <span className="text-ink-muted">
                    ({domainLabels[domain]})
                  </span>
                </li>
              ))
            )}
          </ul>
        </section>
      )}
      {summary.missingImages.length > 0 && (
        <section className="mt-4" aria-labelledby="import-missing-images">
          <h3 id="import-missing-images" className="font-semibold">
            {isDone ? t("doneMissingImages") : t("missingImagesTitle")}
          </h3>
          <ul className="mt-1 list-disc pl-6">
            {summary.missingImages.map((path) => (
              <li key={path} className="font-mono text-sm">
                {path}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
