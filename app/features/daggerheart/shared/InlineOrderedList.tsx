"use client";

import { useId, type ReactNode } from "react";

import MutationResult from "@/app/lib/definitions/types/MutationResult";
import { Button } from "@/app/components/buttons/Button";
import ConfirmDeleteDialog from "@/app/features/records/dialogs/ConfirmDeleteDialog";
import RowActions from "@/app/features/records/list/RowActions";
import useInlineRows from "./hooks/useInlineRows";

export interface InlineOrderedListCopy {
  title: string;
  addButton: string;
  /** The add button's accessible name, when its text is not enough. */
  addButtonLabel?: string | undefined;
  moveUp: (name: string) => string;
  moveDown: (name: string) => string;
  /** Shown instead of the generic failure when the delete is refused. */
  deleteRefused?: string | undefined;
  /** Shown when there are no rows; nothing when absent. */
  empty?: string | undefined;
}

const HEADINGS = {
  2: { Tag: "h2", className: "text-lg font-semibold" },
  3: { Tag: "h3", className: "text-sm font-semibold" },
} as const;

interface InlineOrderedListProps<T extends { id: number; name: string }> {
  /** In position order. */
  items: T[];
  copy: InlineOrderedListCopy;
  /** 3 for a group inside another list's section. */
  headingLevel?: 2 | 3 | undefined;
  className?: string | undefined;
  testId?: string | undefined;
  /** One row as read. */
  renderItem: (item: T) => ReactNode;
  /** The row's form: empty to add (`item` undefined), filled to edit. */
  renderForm: (item: T | undefined, onDone: () => void) => ReactNode;
  reorder: (orderedIds: number[]) => Promise<MutationResult>;
  remove: (id: number) => Promise<MutationResult>;
}

/**
 * An owner's ordered rows, edited inline in its edit dialog (ADR-0011):
 * add, edit, move up or down, delete with a confirmation. The shell of the
 * Daggerheart lists: a class's features, each tier of a subclass's, an
 * adversary's experiences and features, an environment's features.
 */
export default function InlineOrderedList<
  T extends { id: number; name: string },
>({
  items,
  copy,
  headingLevel = 2,
  className = "p-4",
  testId,
  renderItem,
  renderForm,
  reorder,
  remove,
}: InlineOrderedListProps<T>) {
  const titleId = useId();
  const heading = HEADINGS[headingLevel];
  const rows = useInlineRows(items, {
    reorder,
    remove,
    deleteRefused: copy.deleteRefused,
    moveUp: copy.moveUp,
    moveDown: copy.moveDown,
  });

  return (
    <section
      aria-labelledby={titleId}
      className={className}
      data-testid={testId}
    >
      <div className="mb-2 flex items-center justify-between">
        <heading.Tag id={titleId} className={heading.className}>
          {copy.title}
        </heading.Tag>
        <Button
          onClick={() => rows.setIsAdding(true)}
          aria-label={copy.addButtonLabel}
        >
          {copy.addButton}
        </Button>
      </div>

      {rows.isAdding && (
        <div className="mb-3 rounded-md border p-3">
          {renderForm(undefined, () => rows.setIsAdding(false))}
        </div>
      )}

      {items.length === 0 && copy.empty !== undefined ? (
        <p className="text-sm text-ink-muted">{copy.empty}</p>
      ) : (
        <ul className="space-y-2">
          {items.map((item, index) =>
            rows.editingId === item.id ? (
              <li key={item.id} className="rounded-md border p-3">
                {renderForm(item, () => rows.setEditingId(null))}
              </li>
            ) : (
              <li
                key={item.id}
                className="flex items-start justify-between gap-2 rounded-md border px-3 py-2 text-sm"
              >
                <div className="flex-1">{renderItem(item)}</div>
                <RowActions {...rows.actionsOf(item, index)} />
              </li>
            )
          )}
        </ul>
      )}

      {rows.pendingDelete && (
        <ConfirmDeleteDialog
          name={rows.pendingDelete.name}
          isPending={rows.isDeleting}
          onCancel={() => rows.setPendingDelete(null)}
          onConfirm={() => void rows.confirmDelete()}
        />
      )}
    </section>
  );
}
