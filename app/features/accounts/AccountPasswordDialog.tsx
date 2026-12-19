"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import setAccountPassword from "@/app/lib/data/accounts/setAccountPassword";
import type Account from "@/app/lib/definitions/interfaces/users/Account";
import { Dialog } from "@/app/components/overlays/Dialog";
import { FormActions } from "@/app/components/forms/FormActions";
import FormErrorSummary from "@/app/features/records/forms/FormErrorSummary";
import TextInput from "@/app/features/records/forms/inputs/TextInput";
import useAccountMutation from "./hooks/useAccountMutation";

/** Sets one account's password: the hand-performed reset (SPEC-022 §9). */
export default function AccountPasswordDialog({
  account,
  onClose,
}: {
  account: Account;
  onClose: () => void;
}) {
  const t = useTranslations("accounts");
  const [password, setPassword] = useState("");
  const { errors, isBusy, labels, run } = useAccountMutation({
    isInDialog: true,
    onDone: onClose,
  });

  return (
    <Dialog
      title={t("page.setPasswordTitle", { name: account.name })}
      size="sm"
      onClose={onClose}
    >
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          void run(
            () => setAccountPassword({ id: account.id, password }),
            t("page.passwordSet", { name: account.name })
          );
        }}
      >
        <FormErrorSummary errors={errors} labels={labels} />
        <TextInput
          label={t("page.password")}
          inputType="password"
          autoComplete="new-password"
          value={password}
          onChange={(value) => setPassword(String(value ?? ""))}
        />
        <p className="text-sm text-ink-muted">{t("page.firstPasswordHint")}</p>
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
