import ControlType from "@/app/lib/definitions/types/ControlType";
import FieldType from "@/app/lib/definitions/types/FieldType";
import PageMeta from "@/app/lib/definitions/interfaces/meta/PageMeta";
import SessionNoteMetaField from "@/app/lib/definitions/enums/campaign/SessionNoteMetaField";
import nullableToOptional from "@/app/lib/utils/validators/nullableToOptional";
import richTextValidator from "@/app/lib/utils/validators/richTextValidator";
import universalDayValidator from "@/app/lib/utils/validators/universalDayValidator";
import isCalendarDate from "@/app/lib/utils/validators/isCalendarDate";
import z from "zod";

import { MAX_INT4 } from "@/app/lib/config/constants";

/**
 * A session note's own fields (SPEC-039 §5.2, T3) — an entry of the
 * campaign's diary. Outside the metadata layer (ADR-0011): session notes
 * have no list page and no header filters of their own, they exist only on
 * their campaign's "Note" tab, edited by `SessionNoteForm`. Declared here
 * so that form and the save actions read each field's validator and label
 * key rather than restating them. `campaignId` is not a field: the caller
 * supplies it from the campaign page, as `createScene` does `adventureId`.
 */
const sessionNoteMeta = {
  [SessionNoteMetaField.playedOn]: {
    metaField: "playedOn",
    labelKey: "sessionNote.fields.playedOn.label",
    defaultValue: "",
    fieldType: FieldType.string,
    controlType: ControlType.Text,
    // A real-world date as `<input type="date">` writes it, `YYYY-MM-DD`;
    // the actions store it in a `date` column.
    validator: z.string().refine(isCalendarDate, { message: "invalidFormat" }),
  },
  [SessionNoteMetaField.title]: {
    metaField: "title",
    labelKey: "sessionNote.fields.title.label",
    defaultValue: "",
    fieldType: FieldType.string,
    controlType: ControlType.Text,
    validator: z.string().trim().min(1),
  },
  [SessionNoteMetaField.worldDay]: {
    metaField: "worldDay",
    labelKey: "sessionNote.fields.worldDay.label",
    defaultValue: null,
    fieldType: FieldType.integer,
    controlType: ControlType.Text,
    // Optional: `null` = the note names no in-world day (§5.2).
    validator: universalDayValidator.nullable(),
  },
  [SessionNoteMetaField.adventureId]: {
    metaField: "adventureId",
    labelKey: "sessionNote.fields.adventureId.label",
    defaultValue: null,
    fieldType: FieldType.integer,
    controlType: ControlType.Select,
    // One of the campaign's adventures, or none; the actions check that it
    // belongs to the note's campaign.
    validator: z.coerce.number().int().positive().max(MAX_INT4).nullable(),
  },
  [SessionNoteMetaField.body]: {
    metaField: "body",
    labelKey: "sessionNote.fields.body.label",
    defaultValue: "",
    fieldType: FieldType.string,
    // Formatted text (SPEC-019): the validator sanitises it.
    controlType: ControlType.RichText,
    validator: nullableToOptional(richTextValidator().optional()),
  },
  [SessionNoteMetaField.visibleToPlayers]: {
    metaField: "visibleToPlayers",
    labelKey: "sessionNote.fields.visibleToPlayers.label",
    // §9.6: a new entry is shared with the players unless switched off.
    defaultValue: true,
    fieldType: FieldType.boolean,
    controlType: ControlType.Bool,
    validator: z.boolean(),
  },
} satisfies Record<string, PageMeta>;

export default sessionNoteMeta;
