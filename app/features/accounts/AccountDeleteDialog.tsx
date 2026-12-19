"use client";

import { useTranslations } from "next-intl";

import deleteAccount from "@/app/lib/data/accounts/deleteAccount";
import type Account from "@/app/lib/definitions/interfaces/users/Account";
import { Dialog } from "@/app/components/overlays/Dialog";
import { FormActions } from "@/app/components/forms/FormActions";
import FormErrorSummary from "@/app/features/records/forms/FormErrorSummary";
import useAccountMutation from "./hooks/useAccountMutation";

/** Confirms deleting one account; the last-DM refusal shows in the dialog. */
export default function AccountDeleteDialog({
  account,
  onClose,
}: {
  account: Account;
  onClose: () => void;
}) {
  const t = useTranslations("accounts");
  const { errors, isBusy, labels, run } = useAccountMutation({
    isInDialog: true,
    onDone: onClose,
  });

  return (
    <Dialog
      title={t("page.deleteTitle", { name: account.name })}
      description={t("page.deleteBody")}
      size="sm"
      onClose={onClose}
    >
      <FormErrorSummary errors={errors} labels={labels} />
      <FormActions
        submitLabel={t("page.confirmDelete")}
        cancelLabel={t("page.cancel")}
        onCancel={onClose}
        onSubmit={() =>
          void run(() => deleteAccount({ id: account.id }), t("page.deleted"))
        }
        isSubmitDisabled={isBusy}
        isDestructive
      />
    </Dialog>
  );
}
