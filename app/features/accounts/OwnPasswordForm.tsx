"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import changeOwnPassword from "@/app/lib/data/accounts/changeOwnPassword";
import { notifyError, notifySuccess } from "@/app/lib/notifications/notify";
import type FieldErrors from "@/app/lib/definitions/types/FieldErrors";
import FormErrorSummary from "@/app/features/records/forms/FormErrorSummary";
import TextInput from "@/app/features/records/forms/inputs/TextInput";
import { Button } from "@/app/components/buttons/Button";

const EMPTY = { currentPassword: "", newPassword: "" };

/** The signed-in account's password, changed behind the current one. */
export default function OwnPasswordForm() {
  const t = useTranslations("accounts");
  const [passwords, setPasswords] = useState(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isSaving, setIsSaving] = useState(false);

  const save = async () => {
    setIsSaving(true);
    try {
      const result = await changeOwnPassword(passwords);
      if (!result.ok) {
        setErrors(result.errors);
        return;
      }
      setErrors({});
      setPasswords(EMPTY);
      notifySuccess(t("ownPage.passwordChanged"));
    } catch (error) {
      console.error(
        "Failed to change the signed-in account's password:",
        error
      );
      notifyError(t("failed"));
    } finally {
      setIsSaving(false);
    }
  };

  const labels = {
    currentPassword: t("ownPage.currentPassword"),
    newPassword: t("ownPage.newPassword"),
  };

  return (
    <form
      aria-labelledby="own-account-password"
      className="space-y-3 rounded-lg border border-rule bg-surface-raised p-4"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <h2
        id="own-account-password"
        className="font-display text-lg font-semibold"
      >
        {t("ownPage.passwordSection")}
      </h2>
      <FormErrorSummary errors={errors} labels={labels} />
      {(["currentPassword", "newPassword"] as const).map((key) => (
        <TextInput
          key={key}
          label={labels[key]}
          inputType="password"
          autoComplete={
            key === "currentPassword" ? "current-password" : "new-password"
          }
          value={passwords[key]}
          onChange={(value) =>
            setPasswords({ ...passwords, [key]: String(value ?? "") })
          }
        />
      ))}
      <p className="text-sm text-ink-muted">{t("ownPage.passwordHint")}</p>
      <Button type="submit" isPending={isSaving}>
        {t("ownPage.changePassword")}
      </Button>
    </form>
  );
}
