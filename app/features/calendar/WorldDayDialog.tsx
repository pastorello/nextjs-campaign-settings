"use client";

import { FormEvent, ReactNode, useState } from "react";
import { useTranslations } from "next-intl";

import { FormActions } from "@/app/components/forms/FormActions";
import { Dialog } from "@/app/components/overlays/Dialog";
import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import WorldDateValue from "@/app/lib/definitions/interfaces/calendar/WorldDateValue";
import WorldDateInput from "./WorldDateInput";

/**
 * "Imposta data" for a setting that is one whole day — the campaign's today,
 * the moon's reference new moon (SPEC-038 T4). The input's hour is ignored.
 * Mounted only while open, so closing unsaved drops the draft (§5.4). An
 * empty or impossible date is `null`, which would clear the setting, so the
 * save stays disabled and the input's own error stands instead.
 */
export default function WorldDayDialog({
  title,
  legend,
  testId,
  systems,
  initialDay,
  initialSystemId,
  errorSummary,
  isPending,
  onCancel,
  onSave,
}: {
  title: string;
  legend: string;
  testId: string;
  systems: readonly DateSystem[];
  initialDay: number | null;
  initialSystemId: number;
  /** The form's error summary, with the setting's own metadata. */
  errorSummary: ReactNode;
  isPending: boolean;
  onCancel: () => void;
  onSave: (day: number) => void;
}) {
  const t = useTranslations("common.form");
  const [value, setValue] = useState<WorldDateValue>({
    universalDay: initialDay,
    hour: null,
  });
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (value.universalDay === null) return;
    onSave(value.universalDay);
  }
  return (
    <Dialog title={title} size="sm" onClose={onCancel}>
      <form onSubmit={handleSubmit} className="space-y-3" data-testid={testId}>
        {errorSummary}
        <WorldDateInput
          legend={legend}
          systems={systems}
          value={value}
          onChange={setValue}
          initialSystemId={initialSystemId}
        />
        <FormActions
          submitLabel={t("save")}
          cancelLabel={t("cancel")}
          onCancel={onCancel}
          isSubmitDisabled={value.universalDay === null}
          isPending={isPending}
        />
      </form>
    </Dialog>
  );
}
