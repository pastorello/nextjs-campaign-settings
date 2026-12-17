"use client";

import { FormEvent, useState } from "react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import useMutationSubmit from "@/app/lib/hooks/useMutationSubmit";
import createSessionNote from "@/app/lib/data/campaigns/createSessionNote";
import updateSessionNote from "@/app/lib/data/campaigns/updateSessionNote";
import type { SessionNoteFields } from "@/app/lib/data/campaigns/sessionNoteSchema";
import sessionNoteMeta from "@/app/lib/config/campaigns/sessionNoteMeta";
import SessionNoteMetaField from "@/app/lib/definitions/enums/campaign/SessionNoteMetaField";
import type SessionNote from "@/app/lib/definitions/interfaces/campaign/SessionNote";
import type DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import type { ResolvedOption } from "@/app/lib/definitions/types/SelectOption";
import TextInput from "@/app/ui/forms/inputs/TextInput";
import RichTextInput from "@/app/ui/forms/inputs/RichTextInput";
import Select from "@/app/ui/forms/inputs/Select";
import CheckboxInput from "@/app/ui/forms/inputs/CheckboxInput";
import BespokeFormErrorSummary from "@/app/ui/forms/BespokeFormErrorSummary";
import BaseButton from "@/app/ui/buttons/BaseButton";
import ButtonVariant from "@/app/ui/buttons/BaseButton/ButtonVariant";
import ButtonState from "@/app/ui/buttons/BaseButton/ButtonState";
import WorldDateInput from "@/app/ui/calendar/WorldDateInput";

const NONE = 0;

/** Today as `<input type="date">` writes it, in the browser's own zone. */
function todayIso(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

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
  const label = (field: SessionNoteMetaField) =>
    t(sessionNoteMeta[field].labelKey);

  const [playedOn, setPlayedOn] = useState(note?.playedOn ?? todayIso);
  const [title, setTitle] = useState(
    note?.title ?? t("sessionNote.form.defaultTitle", { number: noteCount + 1 })
  );
  const initialWorldDay = note ? note.worldDay : currentDay;
  const [hasWorldDay, setHasWorldDay] = useState(initialWorldDay !== null);
  const [worldDay, setWorldDay] = useState<number | null>(initialWorldDay);
  const [adventureId, setAdventureId] = useState<number>(
    note?.adventureId ?? NONE
  );
  const [body, setBody] = useState(note?.body ?? "");
  const [visibleToPlayers, setVisibleToPlayers] = useState(
    note?.visibleToPlayers ??
      sessionNoteMeta[SessionNoteMetaField.visibleToPlayers].defaultValue
  );
  const { errors, isSaving, submit } = useMutationSubmit();
  const canDate = systems.length > 0;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields: SessionNoteFields = {
      playedOn,
      title,
      worldDay: canDate && hasWorldDay ? worldDay : null,
      adventureId: adventureId === NONE ? null : adventureId,
      body: body.trim() === "" ? null : body,
      visibleToPlayers,
    };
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
      <BespokeFormErrorSummary errors={errors} meta={sessionNoteMeta} />
      <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
        <TextInput
          label={label(SessionNoteMetaField.playedOn)}
          inputType="date"
          value={playedOn}
          onChange={(value) => setPlayedOn(String(value))}
        />
        <TextInput
          label={label(SessionNoteMetaField.title)}
          value={title}
          onChange={(value) => setTitle(String(value))}
        />
      </div>
      {canDate && (
        <>
          <CheckboxInput
            label={t("sessionNote.form.hasWorldDay")}
            value={hasWorldDay}
            onChange={(value) => setHasWorldDay(value === true)}
          />
          {hasWorldDay && (
            <WorldDateInput
              legend={label(SessionNoteMetaField.worldDay)}
              systems={systems}
              value={{ universalDay: worldDay, hour: null }}
              onChange={(value) => setWorldDay(value.universalDay)}
              initialSystemId={displaySystemId}
              withHour={false}
            />
          )}
        </>
      )}
      <Select
        label={label(SessionNoteMetaField.adventureId)}
        keepOrder
        value={adventureId}
        options={[
          {
            value: NONE,
            label: t("sessionNote.fields.adventureId.noneOption"),
          },
          ...adventureOptions,
        ]}
        onChange={(value) => setAdventureId(Number(value))}
      />
      <RichTextInput
        label={label(SessionNoteMetaField.body)}
        value={body}
        onChange={(value) => setBody(String(value))}
      />
      <CheckboxInput
        label={label(SessionNoteMetaField.visibleToPlayers)}
        value={visibleToPlayers}
        onChange={(value) => setVisibleToPlayers(value === true)}
      />
      <div className="flex justify-end gap-2">
        <BaseButton
          buttonState={isSaving ? ButtonState.Loading : ButtonState.Default}
        >
          {note
            ? t("sessionNote.form.editButton")
            : t("sessionNote.form.createButton")}
        </BaseButton>
        <BaseButton
          onClick={onCancel}
          variant={ButtonVariant.secondary}
          buttonState={isSaving ? ButtonState.Disabled : ButtonState.Default}
        >
          {t("common.form.cancel")}
        </BaseButton>
      </div>
    </form>
  );
}
