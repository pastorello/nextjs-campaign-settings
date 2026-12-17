/**
 * One diary entry that links to a record, as the record's "Citato nelle
 * sessioni" block lists it (SPEC-039 §5.3, ADR-0026): the entry's campaign,
 * date played and title, enough to name it and link to it. `playedOn` is
 * `YYYY-MM-DD`, like `SessionNote.playedOn`.
 */
interface SessionMention {
  noteId: number;
  campaignId: number;
  campaignTitle: string;
  playedOn: string;
  title: string;
}

export default SessionMention;
