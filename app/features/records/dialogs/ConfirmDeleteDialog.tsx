"use client";

import { useTranslations } from "next-intl";

import { Dialog } from "@/app/components/overlays/Dialog";
import { ConfirmDeleteForm } from "@/app/features/records/ConfirmDeleteForm";

/** "Eliminare …?": the confirm dialog every inline list deletes through. */
export default function ConfirmDeleteDialog({
  name,
  isPending,
  onCancel,
  onConfirm,
}: {
  /** What is about to go, named in the title. */
  name: string;
  isPending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const t = useTranslations("common.deleteButton");
  return (
    <Dialog
      title={t("confirmTitle", { name })}
      description={t("confirmDescription")}
      size="sm"
      onClose={onCancel}
    >
      <ConfirmDeleteForm
        onCancel={onCancel}
        onConfirm={onConfirm}
        isPending={isPending}
      />
    </Dialog>
  );
}
