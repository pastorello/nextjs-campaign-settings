"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";

import type SessionNote from "@/app/lib/definitions/interfaces/campaign/SessionNote";
import type DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import renderRichText from "@/app/lib/utils/data/renderRichText";
import richTextFirstLine from "@/app/lib/utils/richText/richTextFirstLine";
import BaseButton from "@/app/ui/buttons/BaseButton";
import ButtonSize from "@/app/ui/buttons/BaseButton/ButtonSize";
import ButtonVariant from "@/app/ui/buttons/BaseButton/ButtonVariant";
import EmptyState from "@/app/ui/components/EmptyState";
import Pagination from "@/app/ui/components/pagination";
import WorldDate from "@/app/ui/calendar/WorldDate";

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
  const t = useTranslations();
  const format = useFormatter();
  const [openIds, setOpenIds] = useState<ReadonlySet<number>>(
    () => new Set(focusId === null ? [] : [focusId])
  );

  const playedOnText = (playedOn: string) =>
    format.dateTime(new Date(`${playedOn}T00:00:00.000Z`), {
      dateStyle: "long",
      timeZone: "UTC",
    });

  function toggleOpen(id: number) {
    setOpenIds((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  if (notes.length === 0) {
    return (
      <EmptyState
        title={t("sessionNote.diary.emptyTitle")}
        description={t("sessionNote.diary.emptyDescription")}
      />
    );
  }

  return (
    <section
      className="flex flex-col gap-4"
      aria-label={t("sessionNote.diary.title")}
      data-testid="player-diary"
    >
      <ul className="flex flex-col gap-3">
        {notes.map((note) => {
          const isOpen = openIds.has(note.id);
          const preview = richTextFirstLine(note.body);
          return (
            <li
              key={note.id}
              // The anchor "Citato nelle sessioni" links to (T4).
              id={`session-note-${note.id}`}
              className="scroll-mt-4 rounded-lg border border-rule bg-surface-raised p-4"
              data-testid="session-note"
            >
              <article className="flex flex-col gap-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="grow basis-64">
                    <p className="text-sm text-ink-muted">
                      <time dateTime={note.playedOn}>
                        {playedOnText(note.playedOn)}
                      </time>
                      {note.worldDay !== null && displaySystem && (
                        <>
                          {" · "}
                          <WorldDate
                            universalDay={note.worldDay}
                            system={displaySystem}
                          />
                        </>
                      )}
                    </p>
                    <h2 className="font-display text-lg font-semibold text-ink">
                      {note.title}
                    </h2>
                  </div>
                  {note.body !== null && (
                    <BaseButton
                      onClick={() => toggleOpen(note.id)}
                      size={ButtonSize.small}
                      variant={ButtonVariant.secondary}
                    >
                      {isOpen
                        ? t("sessionNote.list.close")
                        : t("sessionNote.list.open")}
                    </BaseButton>
                  )}
                </div>
                {isOpen && note.body !== null ? (
                  <div className="border-t border-rule pt-2 text-ink">
                    {renderRichText(note.body)}
                  </div>
                ) : (
                  preview && (
                    <p className="truncate text-ink-muted">{preview}</p>
                  )
                )}
              </article>
            </li>
          );
        })}
      </ul>
      <Pagination totalPages={pageCount} />
    </section>
  );
}
