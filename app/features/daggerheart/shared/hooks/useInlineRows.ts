import { useState } from "react";
import { useTranslations } from "next-intl";

import MutationResult from "@/app/lib/definitions/types/MutationResult";
import useReorder from "@/app/lib/hooks/useReorder";
import usePendingDelete from "@/app/lib/hooks/usePendingDelete";
import { notifyError } from "@/app/lib/notifications/notify";
import type { RowActionsProps } from "@/app/features/records/list/RowActions";

/**
 * An inline list's state: which row is being added or edited, each row's
 * move, and the delete awaiting confirmation. A refused delete shows
 * `deleteRefused`, or the generic failure, and closes the dialog.
 * `actionsOf` gives a read row's buttons.
 */
export default function useInlineRows<T extends { id: number; name: string }>(
  items: readonly T[],
  {
    reorder,
    remove,
    deleteRefused,
    moveUp,
    moveDown,
  }: {
    reorder: (orderedIds: number[]) => Promise<MutationResult>;
    remove: (id: number) => Promise<MutationResult>;
    deleteRefused?: string | undefined;
    moveUp: (name: string) => string;
    moveDown: (name: string) => string;
  }
) {
  const t = useTranslations();
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const positionOf = useReorder(items, reorder);
  const pending = usePendingDelete(
    async (item: T) => {
      if ((await remove(item.id)).ok) return;
      notifyError(deleteRefused ?? t("common.deleteButton.deleteFailed"));
      return false;
    },
    (item) => item.name
  );
  const actionsOf = (item: T, index: number): RowActionsProps => ({
    move: {
      ...positionOf(index),
      moveUpLabel: moveUp(item.name),
      moveDownLabel: moveDown(item.name),
    },
    onEdit: () => setEditingId(item.id),
    onDelete: () => pending.setPendingDelete(item),
    editLabel: t("common.table.editItem", { name: item.name }),
    deleteLabel: t("common.table.deleteItem", { name: item.name }),
  });
  return {
    actionsOf,
    isAdding,
    setIsAdding,
    editingId,
    setEditingId,
    ...pending,
  };
}
