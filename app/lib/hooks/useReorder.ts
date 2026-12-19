"use client";

import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import MutationResult from "@/app/lib/definitions/types/MutationResult";
import { notifyError } from "@/app/lib/notifications/notify";

export interface RowPosition {
  isFirst: boolean;
  isLast: boolean;
  onMove: (direction: -1 | 1) => void;
}

/**
 * An ordered list's move up/down. The returned function gives a row's
 * position and its move: the new order of ids goes to `persist`, then the
 * page refreshes. A refused or thrown save is announced as failed.
 */
export default function useReorder<Item extends { id: number }>(
  items: readonly Item[],
  persist: (orderedIds: number[]) => Promise<MutationResult>
): (index: number) => RowPosition {
  const t = useTranslations("common.reorder");
  const router = useRouter();

  async function move(index: number, direction: -1 | 1) {
    const ids = items.map((item) => item.id);
    const [moved] = ids.splice(index, 1);
    if (moved === undefined) return;
    ids.splice(index + direction, 0, moved);

    try {
      const result = await persist(ids);
      if (!result.ok) {
        notifyError(t("failed"));
        return;
      }
      router.refresh();
    } catch {
      notifyError(t("failed"));
    }
  }

  return (index) => ({
    isFirst: index === 0,
    isLast: index === items.length - 1,
    onMove: (direction) => void move(index, direction),
  });
}
