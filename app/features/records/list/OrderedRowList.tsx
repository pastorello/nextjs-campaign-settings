"use client";

import { useState, type ReactNode } from "react";

import MutationResult from "@/app/lib/definitions/types/MutationResult";
import useReorder from "@/app/lib/hooks/useReorder";
import usePendingDelete from "@/app/lib/hooks/usePendingDelete";
import SectionTitle from "@/app/components/typography/SectionTitle";
import { Button } from "@/app/components/buttons/Button";
import ConfirmDeleteDialog from "@/app/features/records/dialogs/ConfirmDeleteDialog";

import type { RowActionsProps } from "./RowActions";

const VARIANTS = {
  section: {
    root: "mt-8",
    header: "mb-4 flex items-center justify-between",
    addPanel: "mb-6 rounded-lg border border-rule bg-surface-raised p-4",
    list: "space-y-4",
    item: "rounded-lg border border-rule bg-surface-raised p-4",
    editingItem: "rounded-lg border border-rule bg-surface-raised p-4",
    empty: undefined,
  },
  nested: {
    root: "",
    header: "mb-2 flex items-center justify-between",
    addPanel: "mb-3 rounded-md border border-rule bg-surface-alt p-3",
    list: "space-y-2",
    item: "flex flex-wrap items-center justify-between gap-2 rounded-md border border-rule px-3 py-2 text-sm",
    editingItem: "rounded-md border border-rule p-3",
    empty: "text-sm text-ink-muted",
  },
} as const;

interface OrderedRowListProps<Item extends { id: number }> {
  /** `section`: a page's main list; `nested`: a list inside another's row. */
  variant: keyof typeof VARIANTS;
  title: string;
  addLabel: string;
  emptyMessage: string;
  /** In position order. */
  items: readonly Item[];
  reorder: (orderedIds: number[]) => Promise<MutationResult>;
  moveLabels: (item: Item) => { moveUpLabel: string; moveDownLabel: string };
  deleteItem: (item: Item) => Promise<void>;
  nameOf: (item: Item) => string;
  /** The row's form: empty to add (`item` undefined), filled to edit. */
  renderForm: (item: Item | undefined, onDone: () => void) => ReactNode;
  /** A row as read, given the props of its `RowActions`. */
  renderItem: (item: Item, actions: RowActionsProps) => ReactNode;
}

/**
 * An ordered list edited inline (ADR-0011): add, edit in place, move up or
 * down, and delete after a confirmation.
 */
export default function OrderedRowList<Item extends { id: number }>({
  variant,
  title,
  addLabel,
  emptyMessage,
  items,
  reorder,
  moveLabels,
  deleteItem,
  nameOf,
  renderForm,
  renderItem,
}: OrderedRowListProps<Item>) {
  const styles = VARIANTS[variant];
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const positionOf = useReorder(items, reorder);
  const { pendingDelete, setPendingDelete, isDeleting, confirmDelete } =
    usePendingDelete(deleteItem, nameOf);

  return (
    <div className={styles.root}>
      <div className={styles.header}>
        {variant === "section" ? (
          <SectionTitle>{title}</SectionTitle>
        ) : (
          <h4 className="font-display text-sm font-semibold">{title}</h4>
        )}
        <Button onClick={() => setIsAdding(true)}>{addLabel}</Button>
      </div>

      {isAdding && (
        <div className={styles.addPanel}>
          {renderForm(undefined, () => setIsAdding(false))}
        </div>
      )}

      {items.length === 0 ? (
        <p className={styles.empty}>{emptyMessage}</p>
      ) : (
        <ul className={styles.list}>
          {items.map((item, index) =>
            editingId === item.id ? (
              <li key={item.id} className={styles.editingItem}>
                {renderForm(item, () => setEditingId(null))}
              </li>
            ) : (
              <li key={item.id} className={styles.item}>
                {renderItem(item, {
                  move: { ...positionOf(index), ...moveLabels(item) },
                  onEdit: () => setEditingId(item.id),
                  onDelete: () => setPendingDelete(item),
                })}
              </li>
            )
          )}
        </ul>
      )}

      {pendingDelete && (
        <ConfirmDeleteDialog
          name={nameOf(pendingDelete)}
          isPending={isDeleting}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => void confirmDelete()}
        />
      )}
    </div>
  );
}
