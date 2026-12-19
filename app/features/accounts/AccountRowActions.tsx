"use client";

import { FormActions } from "@/app/components/forms/FormActions";
import { useState } from "react";
import { useTranslations } from "next-intl";

import deleteAccount from "@/app/lib/data/accounts/deleteAccount";
import setAccountActive from "@/app/lib/data/accounts/setAccountActive";
import setAccountPassword from "@/app/lib/data/accounts/setAccountPassword";
import updateAccount from "@/app/lib/data/accounts/updateAccount";
import type Account from "@/app/lib/definitions/interfaces/users/Account";
import type FieldErrors from "@/app/lib/definitions/types/FieldErrors";
import type MutationResult from "@/app/lib/definitions/types/MutationResult";
import UserRole, { USER_ROLES } from "@/app/lib/definitions/UserRole";
import { notifyError, notifySuccess } from "@/app/lib/notifications/notify";
import { resolveFirstFieldError } from "@/app/lib/utils/i18n/resolveFieldErrors";
import { useRouter } from "@/i18n/navigation";
import ActionsMenu from "@/app/components/overlays/ActionsMenu";
import FormErrorSummary from "@/app/features/records/forms/FormErrorSummary";
import { Dialog } from "@/app/components/overlays/Dialog";
import Select from "@/app/features/records/forms/inputs/Select";
import TextInput from "@/app/features/records/forms/inputs/TextInput";
import { Button } from "@/app/components/buttons/Button";

type Dialog = "edit" | "password" | "delete" | null;

/**
 * One account's actions on the accounts page (SPEC-022 T3): edit its name
 * and role, set its password (the hand-performed reset, §9), disable or
 * activate it, and delete it. "Modifica" stays a button; the rest sit in the
 * row's "⋯" menu, "Elimina…" last in `danger` (SPEC-038 T5). The button and
 * the menu both name the account, since a row of identical "Edit" buttons
 * tells a screen reader nothing. The last-DM
 * refusals come back from the server and are shown as they are.
 */
export default function AccountRowActions({ account }: { account: Account }) {
  const t = useTranslations("accounts");
  const tRoot = useTranslations();
  const router = useRouter();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [name, setName] = useState(account.name);
  const [role, setRole] = useState<UserRole>(account.role);
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  const open = (next: Dialog) => {
    setName(account.name);
    setRole(account.role);
    setPassword("");
    setErrors({});
    setDialog(next);
  };

  /**
   * Runs one mutation. Inside a dialog its field errors stay in the dialog;
   * a refusal of a button without a dialog becomes a toast.
   */
  const run = async (
    mutation: () => Promise<MutationResult>,
    success: string,
    { isInDialog }: { isInDialog: boolean }
  ) => {
    setBusy(true);
    try {
      const result = await mutation();
      if (!result.ok) {
        if (isInDialog) setErrors(result.errors);
        else
          notifyError(
            resolveFirstFieldError(result.errors, tRoot) ?? t("failed")
          );
        return;
      }
      setDialog(null);
      notifySuccess(success);
      router.refresh();
    } catch (error) {
      console.error("An account action failed:", error);
      notifyError(t("failed"));
    } finally {
      setBusy(false);
    }
  };

  const labels = {
    name: t("page.name"),
    role: t("page.role"),
    password: t("page.password"),
  };

  return (
    <div className="flex items-center gap-2">
      <Button variant="secondary" onClick={() => open("edit")}>
        {t("page.edit", { name: account.name })}
      </Button>
      <ActionsMenu
        label={tRoot("common.table.moreActions", { name: account.name })}
        items={[
          {
            key: "password",
            label: t("page.menu.setPassword"),
            onSelect: () => open("password"),
          },
          {
            key: "active",
            label: account.active
              ? t("page.menu.disable")
              : t("page.menu.activate"),
            disabled: busy,
            onSelect: () =>
              void run(
                () =>
                  setAccountActive({ id: account.id, active: !account.active }),
                account.active ? t("page.disabled") : t("page.activated"),
                { isInDialog: false }
              ),
          },
          {
            key: "delete",
            label: t("page.menu.delete"),
            onSelect: () => open("delete"),
            isDanger: true,
          },
        ]}
      />

      {dialog === "edit" && (
        <Dialog
          title={t("page.editTitle", { name: account.name })}
          size="sm"
          onClose={() => setDialog(null)}
        >
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              void run(
                () => updateAccount({ id: account.id, name, role }),
                t("page.saved"),
                { isInDialog: true }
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
              onCancel={() => setDialog(null)}
              isSubmitDisabled={busy}
            />
          </form>
        </Dialog>
      )}

      {dialog === "password" && (
        <Dialog
          title={t("page.setPasswordTitle", { name: account.name })}
          size="sm"
          onClose={() => setDialog(null)}
        >
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              void run(
                () => setAccountPassword({ id: account.id, password }),
                t("page.passwordSet", { name: account.name }),
                { isInDialog: true }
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
            <p className="text-sm text-ink-muted">
              {t("page.firstPasswordHint")}
            </p>
            <FormActions
              submitLabel={t("page.save")}
              cancelLabel={t("page.cancel")}
              onCancel={() => setDialog(null)}
              isSubmitDisabled={busy}
            />
          </form>
        </Dialog>
      )}

      {dialog === "delete" && (
        <Dialog
          title={t("page.deleteTitle", { name: account.name })}
          description={t("page.deleteBody")}
          size="sm"
          onClose={() => setDialog(null)}
        >
          <FormErrorSummary errors={errors} labels={labels} />
          <FormActions
            submitLabel={t("page.confirmDelete")}
            cancelLabel={t("page.cancel")}
            onCancel={() => setDialog(null)}
            onSubmit={() =>
              void run(
                () => deleteAccount({ id: account.id }),
                t("page.deleted"),
                { isInDialog: true }
              )
            }
            isSubmitDisabled={busy}
            isDestructive
          />
        </Dialog>
      )}
    </div>
  );
}
