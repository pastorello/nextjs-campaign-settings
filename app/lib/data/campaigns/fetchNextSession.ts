import "server-only";

import prisma from "@/app/lib/connections/prisma";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";
import GameSystem from "@/app/lib/definitions/GameSystem";
import AdventureStatus from "@/app/lib/definitions/enums/campaign/AdventureStatus";

import { activeCampaigns } from "./activeCampaigns";

/** The overview's "next session" card (SPEC-037 §5.7). */
export interface NextSession {
  campaignId: number;
  campaignTitle: string;
  /** The campaign's "today", a universal day; `null` when none is set. */
  currentDay: number | null;
  currentHour: number | null;
  /** The adventure being prepared, or `null` when every one is done. */
  adventure: {
    id: number;
    title: string;
    status: AdventureStatus;
    position: number;
    sceneCount: number;
  } | null;
  adventureCount: number;
  partySize: number;
  /** The player accounts in the campaign's group (SPEC-022 T5). */
  playerCount: number;
}

/**
 * The campaign the overview prepares the next session of: the route
 * system's most recently updated campaign that is not archived (the DM's
 * answer of 2026-12-11), or `null` when there is none. Its adventure is
 * the first active one in ladder order, else the first planned one.
 *
 * Only data the app already has (SPEC-037 §3): no session tracking. The
 * page calls it for a DM only; campaigns are the DM's working material.
 */
export default async function fetchNextSession(
  system: GameSystem
): Promise<NextSession | null> {
  let row;
  try {
    row = await prisma.campaign.findFirst({
      where: { system, ...activeCampaigns },
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        title: true,
        currentDay: true,
        currentHour: true,
        partySize: true,
        adventures: {
          orderBy: [{ position: "asc" }, { id: "asc" }],
          select: {
            id: true,
            title: true,
            status: true,
            position: true,
            _count: { select: { scenes: true } },
          },
        },
        _count: { select: { members: { where: { role: "player" } } } },
      },
    });
  } catch (error) {
    throw toDatabaseError("reading the next session", error);
  }
  if (!row) return null;

  // `status` is a closed vocabulary in code, stored as a string.
  const statusOf = (status: string) => status as AdventureStatus;
  const adventure =
    row.adventures.find(
      ({ status }) => statusOf(status) === AdventureStatus.Active
    ) ??
    row.adventures.find(
      ({ status }) => statusOf(status) === AdventureStatus.Planned
    ) ??
    null;

  return {
    campaignId: row.id,
    campaignTitle: row.title,
    currentDay: row.currentDay,
    currentHour: row.currentHour,
    adventure: adventure && {
      id: adventure.id,
      title: adventure.title,
      status: statusOf(adventure.status),
      position: adventure.position,
      sceneCount: adventure._count.scenes,
    },
    adventureCount: row.adventures.length,
    partySize: row.partySize,
    playerCount: row._count.members,
  };
}
