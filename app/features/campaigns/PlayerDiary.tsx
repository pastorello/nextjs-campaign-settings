"use client";

import { useTranslations } from "next-intl";

import type SessionNote from "@/app/lib/definitions/interfaces/campaign/SessionNote";
import type DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import EmptyState from "@/app/components/feedback/EmptyState";
import ListPagination from "@/app/features/records/list/ListPagination";

import SessionNoteEntry from "./SessionNoteEntry";

interface PlayerDiaryProps {
  /** One page of the shared entries, newest first (`fetchPlayerDiary`). */
  notes: SessionNote[];
  pageCount: number;
  /** The entry `?note=` opened, shown in full; null = none. */
  focusId?: number | null;
  /** The system in-world days are read in; absent = none shown. */
  displaySystem?: DateSystem | undefined;
}

/**
 * The player's "Diario" (SPEC-039 §5.4, T3b): the campaign's session diary
 * as the DM's list shows it, read-only — no "Nuova sessione", edit or
 * delete. Each entry has its date played, in-world date (when given), title
 * and first line; "Leggi" opens the whole body, whose record links the
 * page's `ResolvedRecordLinks` has already filtered to what the player can
 * read. The adventure is left out: adventures are the DM's prep.
 *
 * The entries are already the shared ones of the player's campaign
 * (`fetchPlayerDiary`); this component filters nothing.
 */
export default function PlayerDiary({
  notes,
  pageCount,
  focusId = null,
  displaySystem,
}: PlayerDiaryProps) {
  const t = useTranslations("sessionNote.diary");

  if (notes.length === 0) {
    return (
      <EmptyState title={t("emptyTitle")} description={t("emptyDescription")} />
    );
  }

  return (
    <section
      className="flex flex-col gap-4"
      aria-label={t("title")}
      data-testid="player-diary"
    >
      <ul className="flex flex-col gap-3">
        {notes.map((note) => (
          <li
            key={note.id}
            // The anchor "Citato nelle sessioni" links to (T4).
            id={`session-note-${note.id}`}
            className="scroll-mt-4 rounded-lg border border-rule bg-surface-raised p-4"
            data-testid="session-note"
          >
            <SessionNoteEntry
              note={note}
              adventure={null}
              displaySystem={displaySystem}
              isInitiallyOpen={note.id === focusId}
              headingLevel={2}
            />
          </li>
        ))}
      </ul>
      <ListPagination totalPages={pageCount} />
    </section>
  );
}
