"use client";

import { useTranslations } from "next-intl";

import type ArchiveProblem from "@/app/lib/import/ArchiveProblem";
import Card from "@/app/components/cards/Card";
import { Button } from "@/app/components/buttons/Button";

/** Every problem the archive has, and the way back to choosing another. */
export default function ImportProblems({
  problems,
  onChooseAnother,
}: {
  problems: ArchiveProblem[];
  onChooseAnother: () => void;
}) {
  const t = useTranslations("common.import");
  return (
    <Card aria-labelledby="import-problems" data-testid="import-problems">
      <h2
        id="import-problems"
        className="font-display text-xl font-bold text-danger"
      >
        {t("problemsTitle")}
      </h2>
      <ul className="mt-3 flex flex-col gap-2">
        {problems.map((problem, index) => (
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
      <Button className="mt-4" variant="secondary" onClick={onChooseAnother}>
        {t("chooseAnother")}
      </Button>
    </Card>
  );
}
