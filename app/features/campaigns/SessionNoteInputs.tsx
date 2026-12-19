"use client";

import { useTranslations } from "next-intl";

import sessionNoteMeta from "@/app/lib/config/campaigns/sessionNoteMeta";
import SessionNoteMetaField from "@/app/lib/definitions/enums/campaign/SessionNoteMetaField";
import type DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import type { ResolvedOption } from "@/app/lib/definitions/types/SelectOption";
import TextInput from "@/app/features/records/forms/inputs/TextInput";
import RichTextInput from "@/app/features/records/forms/inputs/RichTextInput";
import Select from "@/app/features/records/forms/inputs/Select";
import CheckboxInput from "@/app/features/records/forms/inputs/CheckboxInput";

import SessionNoteWorldDay from "./SessionNoteWorldDay";
import { NONE, type SessionNoteDraft } from "./sessionNoteDraft";

interface SessionNoteInputsProps {
  draft: SessionNoteDraft;
  onChange: (draft: SessionNoteDraft) => void;
  adventureOptions: ResolvedOption<number>[];
  /** Every date system; none = no in-world day to ask for. */
  systems: readonly DateSystem[];
  displaySystemId?: number | undefined;
}

/** A diary entry's fields, in the form's order. */
export default function SessionNoteInputs({
  draft,
  onChange,
  adventureOptions,
  systems,
  displaySystemId,
}: SessionNoteInputsProps) {
  const t = useTranslations();
  const label = (field: SessionNoteMetaField) =>
    t(sessionNoteMeta[field].labelKey);
  const set = (patch: Partial<SessionNoteDraft>) =>
    onChange({ ...draft, ...patch });

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
        <TextInput
          label={label(SessionNoteMetaField.playedOn)}
          inputType="date"
          value={draft.playedOn}
          onChange={(value) => set({ playedOn: String(value) })}
        />
        <TextInput
          label={label(SessionNoteMetaField.title)}
          value={draft.title}
          onChange={(value) => set({ title: String(value) })}
        />
      </div>
      {systems.length > 0 && (
        <SessionNoteWorldDay
          legend={label(SessionNoteMetaField.worldDay)}
          value={draft}
          onChange={({ hasWorldDay, worldDay }) =>
            set({ hasWorldDay, worldDay })
          }
          systems={systems}
          displaySystemId={displaySystemId}
        />
      )}
      <Select
        label={label(SessionNoteMetaField.adventureId)}
        shouldKeepOrder
        value={draft.adventureId}
        options={[
          {
            value: NONE,
            label: t("sessionNote.fields.adventureId.noneOption"),
          },
          ...adventureOptions,
        ]}
        onChange={(value) => set({ adventureId: Number(value) })}
      />
      <RichTextInput
        label={label(SessionNoteMetaField.body)}
        value={draft.body}
        onChange={(value) => set({ body: String(value) })}
      />
      <CheckboxInput
        label={label(SessionNoteMetaField.visibleToPlayers)}
        value={draft.visibleToPlayers}
        onChange={(value) => set({ visibleToPlayers: value === true })}
      />
    </>
  );
}
