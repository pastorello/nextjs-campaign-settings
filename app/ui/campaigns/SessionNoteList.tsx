"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import deleteSessionNoteById from "@/app/lib/data/campaigns/deleteSessionNoteById";
import type SessionNote from "@/app/lib/definitions/interfaces/campaign/SessionNote";
import type DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import type { ResolvedOption } from "@/app/lib/definitions/types/SelectOption";
import { notifyError, notifySuccess } from "@/app/lib/notifications/notify";
import renderRichText from "@/app/lib/utils/data/renderRichText";
import richTextFirstLine from "@/app/lib/utils/richText/richTextFirstLine";
import BaseButton from "@/app/ui/buttons/BaseButton";
import ButtonSize from "@/app/ui/buttons/BaseButton/ButtonSize";
import ButtonVariant from "@/app/ui/buttons/BaseButton/ButtonVariant";
import EmptyState from "@/app/ui/components/EmptyState";
import Modal from "@/app/ui/components/Modal";
import Pagination from "@/app/ui/components/pagination";
import PageForm from "@/app/ui/forms/PageForm";
import SectionTitle from "@/app/ui/typography/SectionTitle";
import WorldDate from "@/app/ui/calendar/WorldDate";

import SessionNoteForm from "./SessionNoteForm";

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
  campaignId,
  notes,
  total,
  pageCount,
  currentDay,
  adventureOptions,
  systems,
  displaySystem,
  openNoteId = null,
}: SessionNoteListProps) {
  const t = useTranslations();
  const format = useFormatter();
  const router = useRouter();
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [openIds, setOpenIds] = useState<ReadonlySet<number>>(
    () => new Set(openNoteId === null ? [] : [openNoteId])
  );
  const [pendingDelete, setPendingDelete] = useState<SessionNote | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const formProps = {
    campaignId,
    noteCount: total,
    currentDay,
    adventureOptions,
    systems,
    displaySystemId: displaySystem?.id,
  };
  const adventureTitle = (id: number | null) =>
    id === null
      ? null
      : (adventureOptions.find((option) => option.value === id)?.label ?? null);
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

  async function handleDelete() {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      await deleteSessionNoteById(pendingDelete.id);
      notifySuccess(
        t("common.deleteButton.deleted", { name: pendingDelete.title })
      );
      setPendingDelete(null);
      router.refresh();
    } catch {
      notifyError(t("common.deleteButton.deleteFailed"));
    } finally {
      setIsDeleting(false);
    }
  }

  const addButton = (
    <BaseButton onClick={() => setIsAdding(true)} size={ButtonSize.small}>
      {t("sessionNote.list.addButton")}
    </BaseButton>
  );

  return (
    <section
      className="flex flex-col gap-4"
      aria-label={t("sessionNote.list.title")}
      data-testid="session-notes"
    >
      <div className="flex items-center justify-between gap-3">
        <SectionTitle>{t("sessionNote.list.title")}</SectionTitle>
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
          title={t("sessionNote.list.emptyTitle")}
          description={t("sessionNote.list.emptyDescription")}
          action={addButton}
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {notes.map((note) => {
            const isOpen = openIds.has(note.id);
            const adventure = adventureTitle(note.adventureId);
            const preview = richTextFirstLine(note.body);
            return (
              <li
                key={note.id}
                // The anchor "Citato nelle sessioni" links to (T4).
                id={`session-note-${note.id}`}
                className="scroll-mt-4 rounded-lg border border-rule bg-surface-raised p-4"
                data-testid="session-note"
              >
                {editingId === note.id ? (
                  <SessionNoteForm
                    {...formProps}
                    note={note}
                    onCancel={() => setEditingId(null)}
                    onSaved={() => setEditingId(null)}
                  />
                ) : (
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
                          {adventure && <>{` · ${adventure}`}</>}
                        </p>
                        <h3 className="font-display text-lg font-semibold text-ink">
                          {note.title}
                        </h3>
                        {!note.visibleToPlayers && (
                          <span className="mt-1 inline-block rounded-full border border-ornament px-2 py-0.5 text-sm font-medium text-ornament">
                            {t("sessionNote.list.hidden")}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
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
                        <BaseButton
                          onClick={() => setEditingId(note.id)}
                          size={ButtonSize.small}
                          variant={ButtonVariant.secondary}
                        >
                          {t("common.table.edit")}
                        </BaseButton>
                        <BaseButton
                          onClick={() => setPendingDelete(note)}
                          size={ButtonSize.small}
                          variant={ButtonVariant.danger}
                        >
                          {t("common.form.delete")}
                        </BaseButton>
                      </div>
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
                )}
              </li>
            );
          })}
        </ul>
      )}

      <Pagination totalPages={pageCount} />

      {pendingDelete && (
        <Modal
          isOpen={pendingDelete !== null}
          setIsOpen={(next) => {
            if (!next) setPendingDelete(null);
          }}
          title={t("common.deleteButton.confirmTitle", {
            name: pendingDelete.title,
          })}
          description={t("common.deleteButton.confirmDescription")}
          size="small"
        >
          <PageForm
            onCancel={() => setPendingDelete(null)}
            onSaveFinished={() => void handleDelete()}
            isSaving={isDeleting}
          />
        </Modal>
      )}
    </section>
  );
}
