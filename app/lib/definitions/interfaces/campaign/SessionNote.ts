/**
 * An entry of a campaign's session diary (SPEC-039 §5.2/§6). Outside the
 * metadata layer (ADR-0011), so a plain interface mirroring the
 * `sessionNote` table, like `Scene`. `playedOn` is the real-world date as
 * `YYYY-MM-DD`: a calendar date with no time or zone, so it never shifts a
 * day when read in another time zone.
 */
interface SessionNote {
  id: number;
  campaignId: number;
  adventureId: number | null;
  playedOn: string;
  worldDay: number | null;
  title: string;
  body: string | null;
  visibleToPlayers: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export default SessionNote;
