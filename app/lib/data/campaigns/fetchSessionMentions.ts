import "server-only";

import prisma from "@/app/lib/connections/prisma";
import type RecordLinkDomain from "@/app/lib/definitions/types/RecordLinkDomain";
import type SessionMentions from "@/app/lib/definitions/types/SessionMentions";
import type VisibilityScope from "@/app/lib/data/visibility/VisibilityScope";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";
import recordLinkKey from "@/app/lib/utils/richText/recordLinkKey";

/** A record a page shows, by its record-link domain and id. */
export interface MentionedRecord {
  domain: RecordLinkDomain;
  id: number;
}

/**
 * "Citato nelle sessioni" for every record a page shows, in one query on
 * `sessionNoteMention`'s `(domain, recordId)` index (SPEC-039 §5.3, T4;
 * ADR-0026): the diary entries whose body links to each record, newest
 * first — by date played, then by creation, as the diary lists them.
 *
 * Only the route's system's campaigns count (§5.3.2). A player (`scope` of
 * kind `campaign`) sees only the entries of the campaign they are viewing
 * that are shared with players (§5.3.3, §5.4.4); with no campaign, none. A
 * mention is one row per `(note, domain, record)`, so a note that links a
 * record twice is listed once. A mention of a deleted record is never asked
 * for: the page only asks about records it shows.
 */
export default async function fetchSessionMentions(
  records: readonly MentionedRecord[],
  system: string,
  scope: VisibilityScope
): Promise<SessionMentions> {
  if (records.length === 0) return {};
  // A player's campaign; `undefined` for the DM, who reads every campaign.
  const playerCampaignId =
    scope.kind === "campaign" ? scope.campaignId : undefined;
  if (playerCampaignId === null) return {};

  const idsByDomain = new Map<RecordLinkDomain, Set<number>>();
  for (const { domain, id } of records) {
    const ids = idsByDomain.get(domain) ?? new Set<number>();
    ids.add(id);
    idsByDomain.set(domain, ids);
  }

  try {
    const rows = await prisma.sessionNoteMention.findMany({
      where: {
        OR: [...idsByDomain].map(([domain, ids]) => ({
          domain,
          recordId: { in: [...ids] },
        })),
        note: {
          campaign: { system },
          ...(playerCampaignId !== undefined && {
            campaignId: playerCampaignId,
            visibleToPlayers: true,
          }),
        },
      },
      orderBy: [
        { note: { playedOn: "desc" } },
        { note: { createdAt: "desc" } },
        { noteId: "desc" },
      ],
      select: {
        domain: true,
        recordId: true,
        note: {
          select: {
            id: true,
            campaignId: true,
            playedOn: true,
            title: true,
            campaign: { select: { title: true } },
          },
        },
      },
    });

    const mentions: SessionMentions = {};
    for (const { domain, recordId, note } of rows) {
      // The where clause only asked for record-link domains.
      const key = recordLinkKey(domain as RecordLinkDomain, recordId);
      (mentions[key] ??= []).push({
        noteId: note.id,
        campaignId: note.campaignId,
        campaignTitle: note.campaign.title,
        // A `date` column comes back as UTC midnight; the day is the fact.
        playedOn: note.playedOn.toISOString().slice(0, 10),
        title: note.title,
      });
    }
    return mentions;
  } catch (error) {
    throw toDatabaseError("fetching a record's session mentions", error);
  }
}
