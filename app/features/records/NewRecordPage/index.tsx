"use client";

import type { ReactNode } from "react";
import { useLocale } from "next-intl";

import useGameSystem from "@/app/lib/hooks/useGameSystem";
import { dashboardPath } from "@/i18n/dashboardPath";
import { getPathname, useRouter } from "@/i18n/navigation";
import { RecordFormHandlersProvider } from "../forms/RecordFormHandlers";

export interface NewRecordPageProps {
  /** The admin list the page returns to, e.g. `/admin/spells`. */
  listPath: `/${string}`;
  /** The domain's record form, with no cancel or save callbacks of its own. */
  children: ReactNode;
}

/** A create page: "Annulla" links back to the list, a save returns to it. */
export function NewRecordPage({ listPath, children }: NewRecordPageProps) {
  const router = useRouter();
  const locale = useLocale();
  const list = dashboardPath(useGameSystem(), listPath);

  return (
    <RecordFormHandlersProvider
      value={{
        cancelHref: getPathname({ href: list, locale }),
        onSaveFinished: () => router.push(list),
      }}
    >
      {children}
    </RecordFormHandlersProvider>
  );
}
