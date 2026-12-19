"use client";

import { FormActions } from "@/app/components/forms/FormActions";
import { FormEvent, useState } from "react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import useMutationSubmit from "@/app/lib/hooks/useMutationSubmit";
import createSessionNote from "@/app/lib/data/campaigns/createSessionNote";
import updateSessionNote from "@/app/lib/data/campaigns/updateSessionNote";
import sessionNoteMeta from "@/app/lib/config/campaigns/sessionNoteMeta";
import type SessionNote from "@/app/lib/definitions/interfaces/campaign/SessionNote";
import type DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import type { ResolvedOption } from "@/app/lib/definitions/types/SelectOption";
import FormErrorSummary from "@/app/features/records/forms/FormErrorSummary";

import SessionNoteInputs from "./SessionNoteInputs";
import { sessionNoteFields, toSessionNoteDraft } from "./sessionNoteDraft";

export interface SessionNoteFormProps {
  campaignId: number;
  /** The note being edited; absent for a new one. */
  note?: SessionNote | undefined;
  /** How many notes the campaign has: a new note is "Sessione N + 1". */
  noteCount: number;
  /** The campaign's current day, a new note's in-world day (SPEC-036). */
  currentDay: number | null;
  /** The campaign's adventures, the note's optional adventure. */
  adventureOptions: ResolvedOption<number>[];
  /** Every date system, for the in-world day; none = no in-world day. */
  systems: readonly DateSystem[];
  /** The viewer's display system, the in-world day's starting system. */
  displaySystemId?: number | undefined;
  onCancel: () => void;
  onSaved: () => void;
}

/**
 * Adds or edits an entry of the campaign's session diary (SPEC-039 §5.2,
 * T3): the date played (today by default), a title ("Sessione N" by
 * default), an optional in-world day (the campaign's current day by
 * default), an optional adventure, the formatted body and "Visibile ai
 * giocatori" (on by default, §9.6). Outside the metadata layer (ADR-0011);
 * labels and validators are `sessionNoteMeta`'s.
 */
export default function SessionNoteForm({
  campaignId,
  note,
  noteCount,
  currentDay,
  adventureOptions,
  systems,
  displaySystemId,
  onCancel,
  onSaved,
}: SessionNoteFormProps) {
  const t = useTranslations();
  const router = useRouter();

  const [draft, setDraft] = useState(() =>
    toSessionNoteDraft(
      note,
      t("sessionNote.form.defaultTitle", { number: noteCount + 1 }),
      currentDay
    )
  );
  const { errors, isSaving, submit } = useMutationSubmit();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = sessionNoteFields(draft, systems.length > 0);
    const saved = await submit(() =>
      note
        ? updateSessionNote({ id: note.id, ...fields })
        : createSessionNote({ campaignId, ...fields })
    );
    if (!saved) return;
    router.refresh();
    onSaved();
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className="space-y-4"
      data-testid="session-note-form"
    >
      <FormErrorSummary errors={errors} meta={sessionNoteMeta} />
      <SessionNoteInputs
        draft={draft}
        onChange={setDraft}
        adventureOptions={adventureOptions}
        systems={systems}
        displaySystemId={displaySystemId}
      />
      <FormActions
        submitLabel={t(
          note ? "sessionNote.form.editButton" : "sessionNote.form.createButton"
        )}
        cancelLabel={t("common.form.cancel")}
        onCancel={onCancel}
        isPending={isSaving}
      />
    </form>
  );
}
