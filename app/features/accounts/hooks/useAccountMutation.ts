import { useState } from "react";
import { useTranslations } from "next-intl";

import type FieldErrors from "@/app/lib/definitions/types/FieldErrors";
import type MutationResult from "@/app/lib/definitions/types/MutationResult";
import { notifyError, notifySuccess } from "@/app/lib/notifications/notify";
import { resolveFirstFieldError } from "@/app/lib/utils/i18n/resolveFieldErrors";
import { useRouter } from "@/i18n/navigation";

/**
 * Runs one account mutation. Inside a dialog its field errors stay in the
 * dialog; a refusal of a button without a dialog becomes a toast. On success
 * it toasts, calls `onDone` and refreshes the page.
 */
export default function useAccountMutation({
  isInDialog,
  onDone,
}: {
  isInDialog: boolean;
  onDone?: (() => void) | undefined;
}) {
  const t = useTranslations("accounts");
  const tRoot = useTranslations();
  const router = useRouter();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isBusy, setIsBusy] = useState(false);

  const run = async (
    mutation: () => Promise<MutationResult>,
    success: string
  ) => {
    setIsBusy(true);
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
      onDone?.();
      notifySuccess(success);
      router.refresh();
    } catch (error) {
      console.error("An account action failed:", error);
      notifyError(t("failed"));
    } finally {
      setIsBusy(false);
    }
  };

  const labels = {
    name: t("page.name"),
    role: t("page.role"),
    password: t("page.password"),
  };

  return { errors, isBusy, labels, run };
}
