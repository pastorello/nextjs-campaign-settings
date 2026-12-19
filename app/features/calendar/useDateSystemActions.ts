"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import deleteDateSystemById from "@/app/lib/data/calendar/deleteDateSystemById";
import setDefaultDateSystem from "@/app/lib/data/calendar/setDefaultDateSystem";
import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import MutationResult from "@/app/lib/definitions/types/MutationResult";
import { notifyError, notifySuccess } from "@/app/lib/notifications/notify";
import { resolveFirstFieldError } from "@/app/lib/utils/i18n/resolveFieldErrors";

/**
 * Deleting a date system (after its confirm dialog) and making one the
 * default. A refusal that still arrives — the default moved in another tab —
 * is shown from its field-error key.
 */
export function useDateSystemActions() {
  const t = useTranslations();
  const router = useRouter();
  const [pendingDelete, setPendingDelete] = useState<DateSystem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  function refusal(result: Extract<MutationResult, { ok: false }>) {
    return resolveFirstFieldError(result.errors, t) ?? "";
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      const result = await deleteDateSystemById(pendingDelete.id);
      if (result.ok) {
        notifySuccess(
          t("common.deleteButton.deleted", { name: pendingDelete.name })
        );
        router.refresh();
      } else {
        notifyError(
          t("calendar.systems.deleteRefused", { reason: refusal(result) })
        );
      }
      setPendingDelete(null);
    } catch {
      notifyError(t("common.deleteButton.deleteFailed"));
    } finally {
      setIsDeleting(false);
    }
  }

  async function setDefault(system: DateSystem) {
    try {
      const result = await setDefaultDateSystem(system.id);
      if (!result.ok) {
        notifyError(refusal(result));
        return;
      }
      notifySuccess(
        t("calendar.systems.setDefaultDone", { name: system.name })
      );
      router.refresh();
    } catch {
      notifyError(t("calendar.systems.setDefaultFailed"));
    }
  }

  return {
    pendingDelete,
    setPendingDelete,
    isDeleting,
    confirmDelete,
    setDefault,
  };
}
