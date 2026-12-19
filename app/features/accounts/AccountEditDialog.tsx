"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import updateAccount from "@/app/lib/data/accounts/updateAccount";
import type Account from "@/app/lib/definitions/interfaces/users/Account";
import UserRole, { USER_ROLES } from "@/app/lib/definitions/UserRole";
import { Dialog } from "@/app/components/overlays/Dialog";
import { FormActions } from "@/app/components/forms/FormActions";
import FormErrorSummary from "@/app/features/records/forms/FormErrorSummary";
import Select from "@/app/features/records/forms/inputs/Select";
import TextInput from "@/app/features/records/forms/inputs/TextInput";
import useAccountMutation from "./hooks/useAccountMutation";

/** Edits one account's name and role; mounted fresh on each open. */
export default function AccountEditDialog({
  account,
  onClose,
}: {
  account: Account;
  onClose: () => void;
}) {
  const t = useTranslations("accounts");
  const [name, setName] = useState(account.name);
  const [role, setRole] = useState<UserRole>(account.role);
  const { errors, isBusy, labels, run } = useAccountMutation({
    isInDialog: true,
    onDone: onClose,
  });

  return (
    <Dialog
      title={t("page.editTitle", { name: account.name })}
      size="sm"
      onClose={onClose}
    >
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          void run(
            () => updateAccount({ id: account.id, name, role }),
            t("page.saved")
          );
        }}
      >
        <FormErrorSummary errors={errors} labels={labels} />
        <TextInput
          label={t("page.name")}
          value={name}
          onChange={(value) => setName(String(value ?? ""))}
        />
        <Select
          label={t("page.role")}
          value={role}
          onChange={(value) => setRole(value === "dm" ? "dm" : "player")}
          options={USER_ROLES.map((option) => ({
            value: option,
            label: t(`roles.${option}`),
          }))}
        />
        <FormActions
          submitLabel={t("page.save")}
          cancelLabel={t("page.cancel")}
          onCancel={onClose}
          isSubmitDisabled={isBusy}
        />
      </form>
    </Dialog>
  );
}
