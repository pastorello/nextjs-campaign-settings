"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";

import type SessionNote from "@/app/lib/definitions/interfaces/campaign/SessionNote";
import type DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import renderRichText from "@/app/lib/utils/data/renderRichText";
import richTextFirstLine from "@/app/lib/utils/richText/richTextFirstLine";
import { Tag } from "@/app/components/labels/Tag";
import { Button } from "@/app/components/buttons/Button";
import WorldDate from "@/app/features/calendar/WorldDate";
import RowActions from "@/app/features/records/list/RowActions";

interface SessionNoteEntryProps {
  note: SessionNote;
  /** The adventure's title, when the note names one. */
  adventure: string | null;
  /** The system in-world days are read in; absent = none shown. */
  displaySystem?: DateSystem | undefined;
  /** Open at first: the entry a "Citato nelle sessioni" link named. */
  isInitiallyOpen?: boolean | undefined;
  /** Edit and delete: the DM's list only; the player's diary reads. */
  onEdit?: (() => void) | undefined;
  onDelete?: (() => void) | undefined;
  /** 2 on the player's diary page, where the entries are the page's sections. */
  headingLevel?: 2 | 3;
}

/**
 * One diary entry as read: date played, in-world date, adventure, title,
 * "hidden from players", and its body's first line or, open, all of it.
 */
export default function SessionNoteEntry({
  note,
  adventure,
  displaySystem,
  isInitiallyOpen = false,
  onEdit,
  onDelete,
  headingLevel = 3,
}: SessionNoteEntryProps) {
  const t = useTranslations("sessionNote.list");
  const format = useFormatter();
  const [isOpen, setIsOpen] = useState(isInitiallyOpen);
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const toggle = note.body !== null && (
    <Button onClick={() => setIsOpen(!isOpen)} variant="secondary">
      {isOpen ? t("close") : t("open")}
    </Button>
  );
  const preview = richTextFirstLine(note.body);
  const playedOn = format.dateTime(new Date(`${note.playedOn}T00:00:00.000Z`), {
    dateStyle: "long",
    timeZone: "UTC",
  });

  return (
    <article className="flex flex-col gap-2">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="grow basis-64">
          <p className="text-sm text-ink-muted">
            <time dateTime={note.playedOn}>{playedOn}</time>
            {note.worldDay !== null && displaySystem && (
              <>
                {" · "}
                <WorldDate
                  universalDay={note.worldDay}
                  system={displaySystem}
                />
              </>
            )}
            {adventure && <>{` · ${adventure}`}</>}
          </p>
          <Heading className="font-display text-lg font-semibold text-ink">
            {note.title}
          </Heading>
          {!note.visibleToPlayers && <Tag className="mt-1">{t("hidden")}</Tag>}
        </div>
        {onEdit && onDelete ? (
          <RowActions onEdit={onEdit} onDelete={onDelete}>
            {toggle}
          </RowActions>
        ) : (
          toggle
        )}
      </div>
      {isOpen && note.body !== null ? (
        <div className="border-t border-rule pt-2 text-ink">
          {renderRichText(note.body)}
        </div>
      ) : (
        preview && <p className="truncate text-ink-muted">{preview}</p>
      )}
    </article>
  );
}
