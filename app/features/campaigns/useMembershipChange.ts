"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import type MutationResult from "@/app/lib/definitions/types/MutationResult";
import { notifyError, notifySuccess } from "@/app/lib/notifications/notify";
import { resolveFirstFieldError } from "@/app/lib/utils/i18n/resolveFieldErrors";

/**
 * Adds a player to the group or takes one out: one change at a time
 * (`isBusy`), announced on success, its refusal or failure announced too.
 */
export default function useMembershipChange() {
  const t = useTranslations();
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);

  async function run(mutation: () => Promise<MutationResult>, success: string) {
    setIsBusy(true);
    try {
      const result = await mutation();
      if (!result.ok) {
        notifyError(
          resolveFirstFieldError(result.errors, t) ?? t("accounts.failed")
        );
        return;
      }
      notifySuccess(success);
      router.refresh();
    } catch (error) {
      console.error("A campaign membership change failed:", error);
      notifyError(t("accounts.failed"));
    } finally {
      setIsBusy(false);
    }
  }

  return { isBusy, run };
}
