"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import createAccount from "@/app/lib/data/accounts/createAccount";
import { notifyError, notifySuccess } from "@/app/lib/notifications/notify";
import type FieldErrors from "@/app/lib/definitions/types/FieldErrors";
import UserRole, { USER_ROLES } from "@/app/lib/definitions/UserRole";
import { useRouter } from "@/i18n/navigation";
import FormErrorSummary from "@/app/features/records/forms/FormErrorSummary";
import Select from "@/app/features/records/forms/inputs/Select";
import AccountCredentialsFields, {
  EMPTY_CREDENTIALS,
} from "./AccountCredentialsFields";
import { Button } from "@/app/components/buttons/Button";

/**
 * Creates an account (SPEC-022 T3). A player by default: the DM's own
 * sign-up is T4's, and a second DM is the rarer case. The DM picks the first
 * password and tells it to the person, since the app sends no mail.
 */
export default function NewAccountForm() {
  const t = useTranslations("accounts");
  const router = useRouter();
  const [credentials, setCredentials] = useState(EMPTY_CREDENTIALS);
  const [role, setRole] = useState<UserRole>("player");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);

  const create = async () => {
    setSaving(true);
    try {
      const result = await createAccount({ ...credentials, role });
      if (!result.ok) {
        setErrors(result.errors);
        return;
      }
      setErrors({});
      setCredentials(EMPTY_CREDENTIALS);
      setRole("player");
      notifySuccess(t("page.created"));
      router.refresh();
    } catch (error) {
      console.error("Failed to create an account:", error);
      notifyError(t("failed"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      aria-labelledby="new-account"
      className="max-w-lg space-y-3 rounded-lg border border-rule bg-surface-raised p-4"
      onSubmit={(event) => {
        event.preventDefault();
        void create();
      }}
    >
      <h2 id="new-account" className="font-display text-lg font-semibold">
        {t("page.newTitle")}
      </h2>
      <FormErrorSummary
        errors={errors}
        labels={{
          name: t("page.name"),
          email: t("page.email"),
          password: t("page.password"),
          role: t("page.role"),
        }}
      />
      <AccountCredentialsFields
        value={credentials}
        onChange={setCredentials}
        labels={{
          name: t("page.name"),
          email: t("page.email"),
          password: t("page.password"),
        }}
        emailAutoComplete="off"
      />
      <p className="text-sm text-ink-muted">{t("page.firstPasswordHint")}</p>
      <Select
        label={t("page.role")}
        value={role}
        onChange={(value) => setRole(value === "dm" ? "dm" : "player")}
        options={USER_ROLES.map((option) => ({
          value: option,
          label: t(`roles.${option}`),
        }))}
      />
      <Button type="submit" isPending={saving}>
        {t("page.create")}
      </Button>
    </form>
  );
}
