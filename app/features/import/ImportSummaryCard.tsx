"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

import type { ImportSummary } from "@/app/lib/import/summarizeArchive";
import type { ExportDomain } from "@/app/lib/utils/export/exportManifest";
import Card from "@/app/components/cards/Card";
import ImportSummaryLists from "./ImportSummaryLists";

interface ImportSummaryCardProps {
  summary: ImportSummary;
  /** Each domain's name, in the page's language, in the order to list them. */
  domainLabels: Record<ExportDomain, string>;
  isDone: boolean;
  /** The confirm step's buttons. */
  actions?: ReactNode;
}

/** What the dry run found, or what the import wrote: counts per domain. */
export default function ImportSummaryCard({
  summary,
  domainLabels,
  isDone,
  actions,
}: ImportSummaryCardProps) {
  const t = useTranslations("common.import");
  const domains = Object.keys(domainLabels) as ExportDomain[];
  return (
    <Card aria-labelledby="import-summary" data-testid="import-summary">
      <h2
        id="import-summary"
        className="font-display text-xl font-bold text-ink"
      >
        {isDone ? t("done") : t("summaryTitle")}
      </h2>
      <table className="mt-3 w-full text-left">
        <thead>
          <tr className="border-b border-rule">
            <th scope="col" className="py-1 font-semibold">
              {t("domain")}
            </th>
            <th scope="col" className="py-1 text-right font-semibold">
              {t("count")}
            </th>
          </tr>
        </thead>
        <tbody>
          {domains
            .filter((domain) => summary.counts[domain] > 0)
            .map((domain) => (
              <tr key={domain} className="border-b border-rule">
                <td className="py-1">{domainLabels[domain]}</td>
                <td className="py-1 text-right tabular-nums">
                  {summary.counts[domain]}
                </td>
              </tr>
            ))}
        </tbody>
      </table>
      {!isDone && <p className="mt-3 text-ink-muted">{t("alwaysCreated")}</p>}
      <ImportSummaryLists
        summary={summary}
        domainLabels={domainLabels}
        isDone={isDone}
      />
      {actions}
    </Card>
  );
}
