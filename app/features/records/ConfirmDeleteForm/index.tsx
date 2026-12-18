"use client";

import { useTranslations } from "next-intl";

import { FormActions } from "@/app/components/forms/FormActions";

export interface ConfirmDeleteFormProps {
  onCancel: () => void;
  onConfirm: () => void;
  isPending?: boolean | undefined;
}

/** A delete confirmation's buttons: "Annulla", then "Elimina" in danger. */
export function ConfirmDeleteForm({
  onCancel,
  onConfirm,
  isPending = false,
}: ConfirmDeleteFormProps) {
  const t = useTranslations("common.form");
  return (
    <FormActions
      submitLabel={isPending ? t("deleting") : t("delete")}
      cancelLabel={t("cancel")}
      onCancel={onCancel}
      onSubmit={onConfirm}
      isPending={isPending}
      isDestructive
    />
  );
}
