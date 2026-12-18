"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/app/components/buttons/Button";

/** An inline row form's save and cancel buttons (SPEC-028). */
export default function InlineRowFormButtons({
  submitLabel,
  isSaving,
  onCancel,
}: {
  submitLabel: string;
  isSaving: boolean;
  onCancel: () => void;
}) {
  const t = useTranslations();
  return (
    <div className="flex justify-end gap-2">
      <Button type="submit" isPending={isSaving}>
        {submitLabel}
      </Button>
      <Button onClick={onCancel} variant="secondary" disabled={isSaving}>
        {t("common.form.cancel")}
      </Button>
    </div>
  );
}
