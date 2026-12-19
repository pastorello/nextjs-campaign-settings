"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@/app/components/buttons/Button";
import type { EventItemAttributes } from "./EventList";

/** One event in the list: its details and actions, or its edit form. */
export default function EventListItem({
  attributes,
  isEditing,
  isEditable,
  details,
  renderForm,
  onEdit,
  onDelete,
}: {
  attributes: EventItemAttributes;
  isEditing: boolean;
  isEditable: boolean;
  details: ReactNode;
  renderForm: () => ReactNode;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations();
  return (
    <li
      className={attributes.className}
      data-testid={attributes.testId}
      data-timing={attributes.timing}
    >
      {isEditing ? (
        renderForm()
      ) : (
        <div className="flex items-start justify-between gap-2">
          {details}
          {isEditable && (
            <div className="flex items-center gap-1">
              <Button onClick={onEdit} variant="secondary">
                {t("common.table.edit")}
              </Button>
              <Button onClick={onDelete} variant="danger">
                {t("common.form.delete")}
              </Button>
            </div>
          )}
        </div>
      )}
    </li>
  );
}
