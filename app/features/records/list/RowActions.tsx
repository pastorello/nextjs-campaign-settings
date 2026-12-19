"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@/app/components/buttons/Button";
import {
  MoveButtons,
  type MoveButtonsProps,
} from "@/app/components/buttons/MoveButtons";

export interface RowActionsProps {
  /** Up/down buttons, for a row of an ordered list. */
  move?: MoveButtonsProps | undefined;
  /** Extra buttons, before Modifica. */
  children?: ReactNode;
  onEdit: () => void;
  onDelete: () => void;
  editLabel?: string | undefined;
  deleteLabel?: string | undefined;
}

/** An inline list row's buttons: move, any extra, Modifica and Elimina. */
export default function RowActions({
  move,
  children,
  onEdit,
  onDelete,
  editLabel,
  deleteLabel,
}: RowActionsProps) {
  const t = useTranslations();
  return (
    <div className="flex flex-wrap items-center gap-1">
      {move && <MoveButtons {...move} />}
      {children}
      <Button onClick={onEdit} variant="secondary" aria-label={editLabel}>
        {t("common.table.edit")}
      </Button>
      <Button onClick={onDelete} variant="danger" aria-label={deleteLabel}>
        {t("common.form.delete")}
      </Button>
    </div>
  );
}
