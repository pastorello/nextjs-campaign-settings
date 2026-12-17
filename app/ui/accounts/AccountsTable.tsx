import { getTranslations } from "next-intl/server";

import type Account from "@/app/lib/definitions/interfaces/users/Account";

import AccountRowActions from "./AccountRowActions";

/** Every account, with its actions (SPEC-022 T3). */
export default async function AccountsTable({
  accounts,
  currentUserId,
}: {
  accounts: Account[];
  currentUserId: string;
}) {
  const t = await getTranslations("accounts");

  // Five columns do not fit a phone: the table scrolls inside its own box
  // instead of widening the page.
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full border border-rule bg-surface-raised text-left text-sm">
        <caption className="mb-2 text-left font-display text-lg font-semibold">
          {t("page.listTitle")}
        </caption>
        <thead className="border-b-2 border-accent font-display text-sm uppercase tracking-[.08em] text-ink-muted">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">
              {t("page.name")}
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              {t("page.email")}
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              {t("page.role")}
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              {t("page.status")}
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              {t("page.actions")}
            </th>
          </tr>
        </thead>
        <tbody>
          {accounts.map((account) => (
            <tr
              key={account.id}
              className="border-b border-rule align-top even:bg-surface-alt last-of-type:border-none"
            >
              <th scope="row" className="px-3 py-2 font-medium">
                {account.name}
                {account.id === currentUserId && (
                  <span className="ml-1 font-normal text-ink-muted">
                    {t("page.you")}
                  </span>
                )}
              </th>
              <td className="px-3 py-2">{account.email}</td>
              <td className="px-3 py-2">{t(`roles.${account.role}`)}</td>
              <td className="px-3 py-2">
                {account.active ? t("statuses.active") : t("statuses.inactive")}
              </td>
              <td className="px-3 py-2">
                <AccountRowActions account={account} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
