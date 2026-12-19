"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import updateOwnName from "@/app/lib/data/accounts/updateOwnName";
import { notifyError, notifySuccess } from "@/app/lib/notifications/notify";
import type FieldErrors from "@/app/lib/definitions/types/FieldErrors";
import FormErrorSummary from "@/app/features/records/forms/FormErrorSummary";
import TextInput from "@/app/features/records/forms/inputs/TextInput";
import { Button } from "@/app/components/buttons/Button";

/**
 * The signed-in account's name. The email is shown, not edited: it is how
 * the account signs in, so changing it is another DM's call.
 */
export default function OwnNameForm({
  name: initialName,
  email,
}: {
  name: string;
  email: string;
}) {
  const t = useTranslations("accounts");
  const [name, setName] = useState(initialName);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isSaving, setIsSaving] = useState(false);

  const save = async () => {
    setIsSaving(true);
    try {
      const result = await updateOwnName({ name });
      if (!result.ok) {
        setErrors(result.errors);
        return;
      }
      setErrors({});
      notifySuccess(t("ownPage.nameSaved"));
    } catch (error) {
      console.error("Failed to rename the signed-in account:", error);
      notifyError(t("failed"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form
      aria-labelledby="own-account-name"
      className="space-y-3 rounded-lg border border-rule bg-surface-raised p-4"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <h2 id="own-account-name" className="font-display text-lg font-semibold">
        {t("ownPage.nameSection")}
      </h2>
      <FormErrorSummary errors={errors} labels={{ name: t("ownPage.name") }} />
      <TextInput
        label={t("ownPage.name")}
        value={name}
        autoComplete="name"
        onChange={(value) => setName(String(value ?? ""))}
      />
      <p className="text-sm text-ink-muted">
        {t("ownPage.email")}: {email}
      </p>
      <p className="text-sm text-ink-muted">{t("ownPage.emailHint")}</p>
      <Button type="submit" isPending={isSaving}>
        {t("ownPage.saveName")}
      </Button>
    </form>
  );
}
