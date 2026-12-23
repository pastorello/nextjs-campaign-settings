"use client";

import { useState, useTransition } from "react";

import { useRouter } from "@/i18n/navigation";
import type ArchiveProblem from "@/app/lib/import/ArchiveProblem";
import type { ImportSummary } from "@/app/lib/import/summarizeArchive";

export type ImportActionResult =
  | { ok: true; summary: ImportSummary }
  | { ok: false; problems: ArchiveProblem[] };

export type ImportAction = (formData: FormData) => Promise<ImportActionResult>;

export type ImportStep =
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
 * The import's steps (SPEC-033 T6): choose, read the dry run, confirm. The
 * import reads the file again, so the summary is never trusted for the write.
 */
export function useImportSteps(preview: ImportAction, run: ImportAction) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [step, setStep] = useState<ImportStep>({ kind: "choose" });
  const [isPending, startTransition] = useTransition();

  const perform = (
    action: ImportAction,
    chosen: File,
    onSummary: (summary: ImportSummary) => ImportStep
  ) => {
    startTransition(async () => {
      try {
        const result = await action(archiveForm(chosen));
        setStep(
          result.ok
            ? onSummary(result.summary)
            : { kind: "problems", problems: result.problems }
        );
      } catch {
        setStep({ kind: "failed" });
      }
    });
  };

  return {
    file,
    step,
    isPending,
    read: (chosen: File) => {
      setFile(chosen);
      perform(preview, chosen, (summary) => ({ kind: "confirm", summary }));
    },
    confirm: () => {
      if (file !== null) {
        perform(run, file, (summary) => {
          // Pages already visited must show the new records.
          router.refresh();
          return { kind: "done", summary };
        });
      }
    },
    reset: () => {
      setFile(null);
      setStep({ kind: "choose" });
    },
  };
}
