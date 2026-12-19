"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import setAccountActive from "@/app/lib/data/accounts/setAccountActive";
import type Account from "@/app/lib/definitions/interfaces/users/Account";
import ActionsMenu from "@/app/components/overlays/ActionsMenu";
import { Button } from "@/app/components/buttons/Button";
import AccountEditDialog from "./AccountEditDialog";
import AccountPasswordDialog from "./AccountPasswordDialog";
import AccountDeleteDialog from "./AccountDeleteDialog";
import useAccountMutation from "./hooks/useAccountMutation";

type OpenDialog = "edit" | "password" | "delete" | null;

const DIALOGS = {
  edit: AccountEditDialog,
  password: AccountPasswordDialog,
  delete: AccountDeleteDialog,
} as const;

/**
 * One account's actions on the accounts page (SPEC-022 T3): edit its name
 * and role, set its password, disable or activate it, and delete it.
 * "Modifica" stays a button; the rest sit in the row's "⋯" menu, "Elimina…"
 * last in `danger` (SPEC-038 T5). The button and the menu both name the
 * account, since a row of identical "Edit" buttons tells a screen reader
 * nothing. The last-DM refusals come back from the server as they are.
 */
export default function AccountRowActions({ account }: { account: Account }) {
  const t = useTranslations("accounts");
  const tRoot = useTranslations();
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const toggleActive = useAccountMutation({ isInDialog: false });
  const OpenedDialog = dialog === null ? null : DIALOGS[dialog];

  return (
    <div className="flex items-center gap-2">
      <Button variant="secondary" onClick={() => setDialog("edit")}>
        {t("page.edit", { name: account.name })}
      </Button>
      <ActionsMenu
        label={tRoot("common.table.moreActions", { name: account.name })}
        items={[
          {
            key: "password",
            label: t("page.menu.setPassword"),
            onSelect: () => setDialog("password"),
          },
          {
            key: "active",
            label: account.active
              ? t("page.menu.disable")
              : t("page.menu.activate"),
            disabled: toggleActive.isBusy,
            onSelect: () =>
              void toggleActive.run(
                () =>
                  setAccountActive({ id: account.id, active: !account.active }),
                account.active ? t("page.disabled") : t("page.activated")
              ),
          },
          {
            key: "delete",
            label: t("page.menu.delete"),
            onSelect: () => setDialog("delete"),
            isDanger: true,
          },
        ]}
      />
      {OpenedDialog && (
        <OpenedDialog account={account} onClose={() => setDialog(null)} />
      )}
    </div>
  );
}
