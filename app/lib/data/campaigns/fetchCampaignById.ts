import "server-only";

import prisma from "@/app/lib/connections/prisma";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";
import Campaign from "@/app/lib/definitions/interfaces/campaign/Campaign";
import Adventure from "@/app/lib/definitions/interfaces/campaign/Adventure";
import AdventureStatus from "@/app/lib/definitions/enums/campaign/AdventureStatus";
import { isGameSystem } from "@/app/lib/definitions/GameSystem";
import { isTemperatureBand } from "@/app/lib/weather/TemperatureBand";
import type TemperatureBand from "@/app/lib/weather/TemperatureBand";
import { isWorldEnvironment } from "@/app/lib/weather/WorldEnvironment";
import type WorldEnvironment from "@/app/lib/weather/WorldEnvironment";

export interface CampaignWithAdventures extends Campaign {
  adventures: Adventure[];
  /** The campaign's "today", a universal day; `null` = not set (SPEC-014 §5.5). */
  currentDay: number | null;
  /** The hour of that day, 0–23; `null` = not set (SPEC-036 §5.2). */
  currentHour: number | null;
  /** PF2's temperature category where the party is (SPEC-036 §5.5). */
  temperature: TemperatureBand;
  /** PF2's environment the party is in (SPEC-036 §5.5). */
  environment: WorldEnvironment;
  /** The weather's re-roll count (SPEC-036 §5.4). */
  weatherSeed: number;
  /** When the campaign was archived; `null` = active (SPEC-032 §5.6). */
  archivedAt: Date | null;
  /** The DM's own notes, formatted text; `null` = none (SPEC-039 §5.1). */
  notes: string | null;
}

/**
 * One campaign by id, with its adventures in ladder order — SPEC-013 §5's
 * "campaign page shows its adventures as an ordered ladder" — or `null`
 * when no campaign has that id (SPEC-032 §5.2: the page answers 404).
 *
 * Not filtered by the archive either (SPEC-032 §5.6): an archived campaign
 * stays reachable by its address, with `archivedAt` set for the banner.
 *
 * Not filtered by system: the page compares the campaign's own `system`
 * with the route's and redirects, so it has to be able to read a campaign
 * of another system to know where it lives.
 *
 * Outside the metadata layer (ADR-0011): a plain `select`-and-map read
 * rather than `getQuery`/`buildResultSchema`, which `campaign` and
 * `adventure` never register for.
 */
export default async function fetchCampaignById(
  id: number
): Promise<CampaignWithAdventures | null> {
  let row;
  try {
    row = await prisma.campaign.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        synopsis: true,
        partySize: true,
        currentDay: true,
        currentHour: true,
        temperature: true,
        environment: true,
        weatherSeed: true,
        archivedAt: true,
        notes: true,
        system: true,
        adventures: {
          orderBy: [{ position: "asc" }, { id: "asc" }],
          select: {
            id: true,
            campaignId: true,
            position: true,
            targetLevel: true,
            title: true,
            synopsis: true,
            status: true,
            xpTarget: true,
            currencyTarget: true,
            currencyUnit: true,
            permanentItemTarget: true,
            consumableTarget: true,
          },
        },
      },
    });
  } catch (error) {
    throw toDatabaseError("fetching the campaign", error);
  }

  if (!row) return null;
  // `system` is a raw `String` column (SPEC-018); `createCampaign` writes
  // only a validated `GameSystem`, so anything else is a corrupt row.
  if (!isGameSystem(row.system)) {
    throw toDatabaseError(
      "fetching the campaign",
      new Error(`Campaign ${row.id} has an unknown system "${row.system}".`)
    );
  }

  // Both are raw `String` columns (SPEC-036), written only through
  // `updateCampaignToday`'s enum validators — anything else is corrupt.
  if (
    !isTemperatureBand(row.temperature) ||
    !isWorldEnvironment(row.environment)
  ) {
    throw toDatabaseError(
      "fetching the campaign",
      new Error(
        `Campaign ${row.id} has an unknown temperature "${row.temperature}" or environment "${row.environment}".`
      )
    );
  }

  return {
    id: row.id,
    title: row.title,
    synopsis: row.synopsis,
    partySize: row.partySize,
    currentDay: row.currentDay,
    currentHour: row.currentHour,
    temperature: row.temperature,
    environment: row.environment,
    weatherSeed: row.weatherSeed,
    archivedAt: row.archivedAt,
    notes: row.notes,
    system: row.system,
    // `status` is a raw `String` column (SPEC-013 §6); the three values
    // written to it are exactly `AdventureStatus`'s members, enforced at
    // write time by `adventureMeta.status`'s `z.nativeEnum` validator.
    adventures: row.adventures.map((adventure) => ({
      ...adventure,
      status: adventure.status as AdventureStatus,
    })),
  };
}
