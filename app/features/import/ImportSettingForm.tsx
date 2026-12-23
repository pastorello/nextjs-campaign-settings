"use client";

import { useTranslations } from "next-intl";

import type { ExportDomain } from "@/app/lib/utils/export/exportManifest";
import FileDropZone from "@/app/components/forms/FileDropZone";
import { Button } from "@/app/components/buttons/Button";
import ImportProblems from "./ImportProblems";
import ImportSummaryCard from "./ImportSummaryCard";
import {
  importSettingArchive,
  previewSettingArchive,
} from "./postSettingArchive";
import { type ImportAction, useImportSteps } from "./useImportSteps";

export type { ImportActionResult } from "./useImportSteps";

interface ImportSettingFormProps {
  /** The dry run: reads the archive, writes nothing. */
  preview?: ImportAction;
  /** The import itself, in one transaction. */
  run?: ImportAction;
  /** Each domain's name, in the page's language, in the order to list them. */
  domainLabels: Record<ExportDomain, string>;
}

/**
 * The import page's form (SPEC-033 T6, §5 Import steps 1–2): the DM picks
 * an archive, sees what the dry run found — the counts, the names that will
 * exist twice, the images left out, or every problem — and only then
 * confirms. Nothing is written before the confirm.
 */
export default function ImportSettingForm({
  preview = previewSettingArchive,
  run = importSettingArchive,
  domainLabels,
}: ImportSettingFormProps) {
  const t = useTranslations("common.import");
  const { file, step, isPending, read, confirm, reset } = useImportSteps(
    preview,
    run
  );

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <p className="text-ink-muted">{t("intro")}</p>
      {(step.kind === "choose" || step.kind === "failed") && (
        <FileDropZone
          label={t("archive")}
          accept=".zip,application/zip"
          buttonLabel={t("choose")}
          hint={t("dropHint")}
          isBusy={isPending}
          fileName={file?.name}
          error={step.kind === "failed" ? t("failed") : null}
          onFile={read}
          testId="import-archive"
        />
      )}
      {step.kind === "problems" && (
        <ImportProblems problems={step.problems} onChooseAnother={reset} />
      )}
      {(step.kind === "confirm" || step.kind === "done") && (
        <ImportSummaryCard
          summary={step.summary}
          domainLabels={domainLabels}
          isDone={step.kind === "done"}
          actions={
            step.kind === "confirm" && (
              <div className="mt-6 flex flex-wrap gap-2">
                <Button onClick={confirm} isPending={isPending}>
                  {t("confirm")}
                </Button>
                <Button
                  variant="secondary"
                  onClick={reset}
                  disabled={isPending}
                >
                  {t("chooseAnother")}
                </Button>
              </div>
            )
          }
        />
      )}
    </div>
  );
}
