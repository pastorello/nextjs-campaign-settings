"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@/app/components/buttons/Button";
import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import ConfirmDeleteDialog from "@/app/features/records/dialogs/ConfirmDeleteDialog";
import DateSystemForm from "./DateSystemForm";
import DateSystemRow from "./DateSystemRow";
import { useDateSystemActions } from "./useDateSystemActions";

interface DateSystemsPanelProps {
  /** Every date system, universal first, as `fetchDateSystems` returns them. */
  systems: DateSystem[];
}

/**
 * The date systems half of `/world/calendar` (SPEC-014 §5.2, §5.7): the
 * universal count first, then the DM's own systems, the default marked;
 * create, edit and delete inline; "Make default" on every other row.
 * Outside the metadata layer — a settings panel, not a domain (§7) — so a
 * bespoke list like `LootList`, with the same confirm dialog for deletes.
 */
export default function DateSystemsPanel({ systems }: DateSystemsPanelProps) {
  const t = useTranslations();
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const actions = useDateSystemActions();
  const { pendingDelete, setPendingDelete } = actions;
  const others = systems.filter((system) => !system.isUniversal);
  return (
    <div className="space-y-3">
      <ul aria-label={t("calendar.systems.title")} className="space-y-2">
        {systems.map((system) =>
          editingId === system.id ? (
            <li
              key={system.id}
              className="rounded-md border border-rule bg-surface-raised p-3"
            >
              <FormHeading>
                {t("calendar.systems.form.editTitle", { name: system.name })}
              </FormHeading>
              <DateSystemForm
                system={system}
                onCancel={() => setEditingId(null)}
                onSaved={() => setEditingId(null)}
              />
            </li>
          ) : (
            <DateSystemRow
              key={system.id}
              system={system}
              onSetDefault={() => void actions.setDefault(system)}
              onEdit={() => setEditingId(system.id)}
              onDelete={() => setPendingDelete(system)}
            />
          )
        )}
      </ul>
      {others.length === 0 && (
        <p className="text-sm text-ink-muted">{t("calendar.systems.empty")}</p>
      )}
      {isAdding ? (
        <div className="rounded-md border border-rule bg-surface-raised p-3">
          <FormHeading>{t("calendar.systems.form.createTitle")}</FormHeading>
          <DateSystemForm
            onCancel={() => setIsAdding(false)}
            onSaved={() => setIsAdding(false)}
          />
        </div>
      ) : (
        <Button onClick={() => setIsAdding(true)}>
          {t("calendar.systems.addButton")}
        </Button>
      )}
      {pendingDelete !== null && (
        <ConfirmDeleteDialog
          name={pendingDelete.name}
          isPending={actions.isDeleting}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => void actions.confirmDelete()}
        />
      )}
    </div>
  );
}

function FormHeading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-2 font-display text-sm font-semibold">{children}</h3>
  );
}
