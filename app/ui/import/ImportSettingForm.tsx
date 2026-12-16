"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";

import type ArchiveProblem from "@/app/lib/import/ArchiveProblem";
import type { ImportSummary } from "@/app/lib/import/summarizeArchive";
import type { ExportDomain } from "@/app/lib/utils/export/exportManifest";
import Card from "@/app/ui/containers/Card";
import BaseButton from "@/app/ui/buttons/BaseButton";
import ButtonState from "@/app/ui/buttons/BaseButton/ButtonState";
import ButtonVariant from "@/app/ui/buttons/BaseButton/ButtonVariant";
import FileDropZone from "@/app/ui/forms/inputs/FileDropZone";

export type ImportActionResult =
  | { ok: true; summary: ImportSummary }
  | { ok: false; problems: ArchiveProblem[] };

type ImportAction = (formData: FormData) => Promise<ImportActionResult>;

interface ImportSettingFormProps {
  /** The dry run: reads the archive, writes nothing (`previewSettingImport`). */
  preview: ImportAction;
  /** The import itself, in one transaction (`importSetting`). */
  run: ImportAction;
  /** Each domain's name, in the page's language, in the order to list them. */
  domainLabels: Record<ExportDomain, string>;
}

type Step =
  | { kind: "choose" }
  | { kind: "problems"; problems: ArchiveProblem[] }
  | { kind: "confirm"; summary: ImportSummary }
  | { kind: "done"; summary: ImportSummary }
  | { kind: "failed" };

const archiveForm = (file: File) => {
  const data = new FormData();
  data.set("archive", file);
  return data;
};

/**
 * The import page's form (SPEC-033 T6, §5 Import steps 1–2): the DM picks
 * an archive, sees what the dry run found — the counts, the names that will
 * exist twice, the images left out, or every problem — and only then
 * confirms. Nothing is written before the confirm; the import itself reads
 * the file again, so the summary is never trusted for the write.
 */
export default function ImportSettingForm({
  preview,
  run,
  domainLabels,
}: ImportSettingFormProps) {
  const t = useTranslations("common.import");
  const [file, setFile] = useState<File | null>(null);
  const [step, setStep] = useState<Step>({ kind: "choose" });
  const [pending, startTransition] = useTransition();

  function read(chosen: File) {
    setFile(chosen);
    startTransition(async () => {
      try {
        const result = await preview(archiveForm(chosen));
        setStep(
          result.ok
            ? { kind: "confirm", summary: result.summary }
            : { kind: "problems", problems: result.problems }
        );
      } catch {
        setStep({ kind: "failed" });
      }
    });
  }

  function confirm() {
    if (file === null) return;
    startTransition(async () => {
      try {
        const result = await run(archiveForm(file));
        setStep(
          result.ok
            ? { kind: "done", summary: result.summary }
            : { kind: "problems", problems: result.problems }
        );
      } catch {
        setStep({ kind: "failed" });
      }
    });
  }

  function reset() {
    setFile(null);
    setStep({ kind: "choose" });
  }

  const domains = Object.keys(domainLabels) as ExportDomain[];

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <p className="text-ink-muted">{t("intro")}</p>

      {(step.kind === "choose" || step.kind === "failed") && (
        <FileDropZone
          label={t("archive")}
          accept=".zip,application/zip"
          buttonLabel={t("choose")}
          hint={t("dropHint")}
          busy={pending}
          fileName={file?.name}
          error={step.kind === "failed" ? t("failed") : null}
          onFile={read}
          testId="import-archive"
        />
      )}

      {step.kind === "problems" && (
        <Card aria-labelledby="import-problems" data-testid="import-problems">
          <h2
            id="import-problems"
            className="font-display text-xl font-bold text-danger"
          >
            {t("problemsTitle")}
          </h2>
          <ul className="mt-3 flex flex-col gap-2">
            {step.problems.map((problem, index) => (
              <li key={`${problem.entry}-${index}`} className="text-ink">
                <span className="font-mono text-sm">{problem.entry}</span>
                <span className="block">
                  {t(`problems.${problem.code}`)}
                  {problem.detail !== undefined && (
                    <span className="ml-1 font-mono text-sm text-ink-muted">
                      ({problem.detail})
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          <BaseButton
            className="mt-4"
            variant={ButtonVariant.secondary}
            onClick={reset}
          >
            {t("chooseAnother")}
          </BaseButton>
        </Card>
      )}

      {(step.kind === "confirm" || step.kind === "done") && (
        <Card aria-labelledby="import-summary" data-testid="import-summary">
          <h2
            id="import-summary"
            className="font-display text-xl font-bold text-ink"
          >
            {step.kind === "done" ? t("done") : t("summaryTitle")}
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
                .filter((domain) => step.summary.counts[domain] > 0)
                .map((domain) => (
                  <tr key={domain} className="border-b border-rule">
                    <td className="py-1">{domainLabels[domain]}</td>
                    <td className="py-1 text-right tabular-nums">
                      {step.summary.counts[domain]}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          {step.kind === "confirm" && (
            <p className="mt-3 text-ink-muted">{t("alwaysCreated")}</p>
          )}

          {step.kind === "confirm" &&
            Object.keys(step.summary.collisions).length > 0 && (
              <section className="mt-4" aria-labelledby="import-collisions">
                <h3 id="import-collisions" className="font-semibold">
                  {t("collisionsTitle")}
                </h3>
                <ul className="mt-1 list-disc pl-6">
                  {domains.flatMap((domain) =>
                    (step.summary.collisions[domain] ?? []).map((name) => (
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

          {step.summary.missingImages.length > 0 && (
            <section className="mt-4" aria-labelledby="import-missing-images">
              <h3 id="import-missing-images" className="font-semibold">
                {step.kind === "done"
                  ? t("doneMissingImages")
                  : t("missingImagesTitle")}
              </h3>
              <ul className="mt-1 list-disc pl-6">
                {step.summary.missingImages.map((path) => (
                  <li key={path} className="font-mono text-sm">
                    {path}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {step.kind === "confirm" && (
            <div className="mt-6 flex flex-wrap gap-2">
              <BaseButton
                onClick={confirm}
                buttonState={
                  pending ? ButtonState.Loading : ButtonState.Default
                }
              >
                {t("confirm")}
              </BaseButton>
              <BaseButton
                variant={ButtonVariant.secondary}
                onClick={reset}
                disabled={pending}
              >
                {t("chooseAnother")}
              </BaseButton>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
