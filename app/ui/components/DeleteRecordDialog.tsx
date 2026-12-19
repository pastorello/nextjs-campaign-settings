"use client";

import type { Dispatch, SetStateAction } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import { notifyError, notifySuccess } from "@/app/lib/notifications/notify";
import PageType from "@/app/lib/definitions/types/PageType";
import type FieldErrorMessage from "@/app/lib/definitions/types/FieldErrorMessage";
import { Dialog } from "@/app/components/overlays/Dialog";
import { ConfirmDeleteForm } from "@/app/features/records/ConfirmDeleteForm";

interface DeleteRecordDialogProps {
  pageName: string;
  pageId: number;
  pageType: PageType;
  isOpen: boolean;
  setIsOpen: Dispatch<SetStateAction<boolean>>;
}

/**
 * A row's delete confirmation, then the domain's `DELETE` route. Was
 * `DeleteButton`, which owned its own trigger; since SPEC-037 §5.6 the
 * trigger is the row menu's "Elimina…", so the dialog is controlled by it.
 */
const DeleteRecordDialog = ({
  pageName,
  pageId,
  pageType,
  isOpen,
  setIsOpen,
}: DeleteRecordDialogProps) => {
  const t = useTranslations("common");
  const router = useRouter();

  const handleDelete = async () => {
    try {
      const response = await fetch(`/api/${pageType}/${pageId}`, {
        method: "DELETE",
      });
      const data = (await response.json()) as {
        success?: boolean;
        error?: string;
        refusal?: FieldErrorMessage;
      };

      if (data.success === true) {
        notifySuccess(t("deleteButton.deleted", { name: pageName }));
        router.refresh();
        return;
      }

      // The handler says which of the two it was — a missing record or a
      // failed query (TD-13) — and TD-10 finally gives it somewhere to appear
      // that is not a browser alert().
      // A refusal with a catalogue key (a Daggerheart domain still in use,
      // SPEC-021 T2) is shown translated rather than as the server's prose.
      if (data.refusal) {
        notifyError(t(`fieldErrors.${data.refusal.key}`, data.refusal.values));
        return;
      }
      notifyError(data.error ?? t("deleteButton.deleteFailed"));
    } catch {
      notifyError(t("deleteButton.networkFailed"));
    }
  };

  return isOpen ? (
    <Dialog
      title={t("deleteButton.confirmTitle", { name: pageName })}
      description={t("deleteButton.confirmDescription")}
      size="sm"
      onClose={() => setIsOpen(false)}
    >
      <ConfirmDeleteForm
        onCancel={() => setIsOpen(false)}
        onConfirm={() => {
          setIsOpen(false);
          void handleDelete();
        }}
      />
    </Dialog>
  ) : null;
};

export default DeleteRecordDialog;
