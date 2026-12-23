"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import deleteSessionNoteById from "@/app/lib/data/campaigns/deleteSessionNoteById";
import type SessionNote from "@/app/lib/definitions/interfaces/campaign/SessionNote";
import type DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import type { ResolvedOption } from "@/app/lib/definitions/types/SelectOption";
import usePendingDelete from "@/app/lib/hooks/usePendingDelete";
import EmptyState from "@/app/components/feedback/EmptyState";
import ListPagination from "@/app/features/records/list/ListPagination";
import SectionTitle from "@/app/components/typography/SectionTitle";
import { Button } from "@/app/components/buttons/Button";
import ConfirmDeleteDialog from "@/app/features/records/dialogs/ConfirmDeleteDialog";

import SessionNoteForm from "./SessionNoteForm";
import SessionNoteItem from "./SessionNoteItem";

interface SessionNoteListProps {
  campaignId: number;
  /** One page of the diary, newest first (`fetchSessionNotes`). */
  notes: SessionNote[];
  /** How many notes the campaign has in all. */
  total: number;
  pageCount: number;
  /** The campaign's current day, a new note's in-world day. */
  currentDay: number | null;
  /** The campaign's adventures, in ladder order. */
  adventureOptions: ResolvedOption<number>[];
  /** Every date system; none = notes carry no in-world day. */
  systems: readonly DateSystem[];
  /** The system in-world days are read in; absent = none shown. */
  displaySystem?: DateSystem | undefined;
  /** An entry to show open: the one a "Citato nelle sessioni" link named. */
  openNoteId?: number | null | undefined;
}

/**
 * The campaign's session diary (SPEC-039 §5.2, T3), on the "Note" tab
 * under the campaign's own notes: newest first, each entry with its date
 * played, title, in-world date and adventure (when given) and its body's
 * first line; "Leggi" opens the whole entry, whose record links open the
 * records. "Nuova sessione", edit and delete (asking first) as for a scene.
 * An entry hidden from the players says so. Paged at `ListPage`'s size,
 * through `?page=`; `openNoteId` opens one entry, reached at
 * `#session-note-<id>` (T4). The DM's view: the player's read-only "Diario" is T3b.
 */
export default function SessionNoteList({
  notes,
  total,
  pageCount,
  displaySystem,
  openNoteId = null,
  ...formFields
}: SessionNoteListProps) {
  const t = useTranslations("sessionNote.list");
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const { pendingDelete, setPendingDelete, isDeleting, confirmDelete } =
    usePendingDelete<SessionNote>(
      (note) => deleteSessionNoteById(note.id),
      (note) => note.title
    );

  const formProps = {
    ...formFields,
    noteCount: total,
    displaySystemId: displaySystem?.id,
  };

  const addButton = (
    <Button onClick={() => setIsAdding(true)}>{t("addButton")}</Button>
  );

  return (
    <section
      className="flex flex-col gap-4"
      aria-label={t("title")}
      data-testid="session-notes"
    >
      <div className="flex items-center justify-between gap-3">
        <SectionTitle>{t("title")}</SectionTitle>
        {notes.length > 0 && !isAdding && addButton}
      </div>

      {isAdding && (
        <div className="rounded-lg border border-rule bg-surface-raised p-4">
          <SessionNoteForm
            {...formProps}
            onCancel={() => setIsAdding(false)}
            onSaved={() => setIsAdding(false)}
          />
        </div>
      )}

      {notes.length === 0 && !isAdding ? (
        <EmptyState
          title={t("emptyTitle")}
          description={t("emptyDescription")}
          action={addButton}
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {notes.map((note) => (
            <SessionNoteItem
              key={note.id}
              note={note}
              isEditing={editingId === note.id}
              formProps={formProps}
              displaySystem={displaySystem}
              isInitiallyOpen={note.id === openNoteId}
              onEdit={() => setEditingId(note.id)}
              onDoneEditing={() => setEditingId(null)}
              onDelete={() => setPendingDelete(note)}
            />
          ))}
        </ul>
      )}

      <ListPagination totalPages={pageCount} />

      {pendingDelete && (
        <ConfirmDeleteDialog
          name={pendingDelete.title}
          isPending={isDeleting}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => void confirmDelete()}
        />
      )}
    </section>
  );
}
