import type SessionMention from "@/app/lib/definitions/interfaces/campaign/SessionMention";

/** Two diary entries that link to a record (SPEC-039 T4), newest first. */
export const sessionMentions: SessionMention[] = [
  {
    noteId: 12,
    campaignId: 1,
    campaignTitle: "La caduta di Kang",
    playedOn: "2026-12-12",
    title: "Sessione 4",
  },
  {
    noteId: 9,
    campaignId: 1,
    campaignTitle: "La caduta di Kang",
    playedOn: "2026-11-28",
    title: "Sessione 3",
  },
];
