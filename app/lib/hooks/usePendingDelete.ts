"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import { notifyError, notifySuccess } from "@/app/lib/notifications/notify";

/**
 * An inline list's delete: the item awaiting confirmation, then the delete
 * itself, announced by name, and a refresh. A thrown delete is announced as
 * failed and leaves the dialog open.
 */
export default function usePendingDelete<Item>(
  deleteItem: (item: Item) => Promise<void>,
  nameOf: (item: Item) => string
) {
  const t = useTranslations("common.deleteButton");
  const router = useRouter();
  const [pendingDelete, setPendingDelete] = useState<Item | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  async function confirmDelete() {
    if (pendingDelete === null) return;
    setIsDeleting(true);
    try {
      await deleteItem(pendingDelete);
      notifySuccess(t("deleted", { name: nameOf(pendingDelete) }));
      setPendingDelete(null);
      router.refresh();
    } catch {
      notifyError(t("deleteFailed"));
    } finally {
      setIsDeleting(false);
    }
  }

  return { pendingDelete, setPendingDelete, isDeleting, confirmDelete };
}
