"use client";

import type SessionNote from "@/app/lib/definitions/interfaces/campaign/SessionNote";
import type DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";

import SessionNoteForm, { type SessionNoteFormProps } from "./SessionNoteForm";
import SessionNoteEntry from "./SessionNoteEntry";

interface SessionNoteItemProps {
  note: SessionNote;
  isEditing: boolean;
  formProps: Omit<SessionNoteFormProps, "note" | "onCancel" | "onSaved">;
  displaySystem?: DateSystem | undefined;
  isInitiallyOpen: boolean;
  onEdit: () => void;
  onDoneEditing: () => void;
  onDelete: () => void;
}

/**
 * A diary entry in the list, read or edited in place, at the
 * `#session-note-<id>` anchor "Citato nelle sessioni" links to (T4).
 */
export default function SessionNoteItem({
  note,
  isEditing,
  formProps,
  displaySystem,
  isInitiallyOpen,
  onEdit,
  onDoneEditing,
  onDelete,
}: SessionNoteItemProps) {
  const adventure =
    formProps.adventureOptions.find(
      (option) => option.value === note.adventureId
    )?.label ?? null;

  return (
    <li
      id={`session-note-${note.id}`}
      className="scroll-mt-4 rounded-lg border border-rule bg-surface-raised p-4"
      data-testid="session-note"
    >
      {isEditing ? (
        <SessionNoteForm
          {...formProps}
          note={note}
          onCancel={onDoneEditing}
          onSaved={onDoneEditing}
        />
      ) : (
        <SessionNoteEntry
          note={note}
          adventure={adventure}
          displaySystem={displaySystem}
          isInitiallyOpen={isInitiallyOpen}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      )}
    </li>
  );
}
