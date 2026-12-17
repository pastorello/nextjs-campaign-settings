"use server";

import { isGameSystem } from "@/app/lib/definitions/GameSystem";
import type SessionMention from "@/app/lib/definitions/interfaces/campaign/SessionMention";
import type { SessionNoteReader } from "@/app/lib/utils/campaigns/sessionNoteHref";
import getVisibilityScope from "@/app/lib/data/visibility/getVisibilityScope";
import recordLinkKey from "@/app/lib/utils/richText/recordLinkKey";

import fetchSessionMentions from "./fetchSessionMentions";

/**
 * "Citato nelle sessioni" for one place, from its map popover (SPEC-039
 * T4): the map loads client-side, so the read is a Server Action, like the
 * popover's other lists. The reader's scope applies as on every record page;
 * a player asking about a place their campaign cannot see gets nothing, so
 * the answer never tells a hidden place from one with no mentions.
 */
export default async function fetchPlaceSessionMentions(
  zoneId: number,
  system: string
): Promise<{ mentions: SessionMention[]; reader: SessionNoteReader }> {
  const scope = await getVisibilityScope();
  const reader = scope.kind === "all" ? "dm" : "player";
  if (!Number.isInteger(zoneId) || zoneId <= 0 || !isGameSystem(system)) {
    return { mentions: [], reader };
  }
  if (scope.kind === "campaign" && !scope.zones.has(zoneId)) {
    return { mentions: [], reader };
  }
  const mentions = await fetchSessionMentions(
    [{ domain: "places", id: zoneId }],
    system,
    scope
  );
  return { mentions: mentions[recordLinkKey("places", zoneId)] ?? [], reader };
}
