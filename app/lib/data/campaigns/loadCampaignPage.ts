import "server-only";

import type GameSystem from "@/app/lib/definitions/GameSystem";
import { resolveDisplayDateSystem } from "@/app/lib/calendar/resolveDisplayDateSystem";
import { upcomingEvents } from "@/app/lib/calendar/upcomingEvents";
import fetchCampaigns from "@/app/lib/data/campaigns/fetchCampaigns";
import fetchAdventureSceneProgress from "@/app/lib/data/campaigns/fetchAdventureSceneProgress";
import fetchCampaignPlayers from "@/app/lib/data/campaigns/fetchCampaignPlayers";
import fetchSessionNotes from "@/app/lib/data/campaigns/fetchSessionNotes";
import fetchCampaignEvents from "@/app/lib/data/calendar/fetchCampaignEvents";
import fetchDateSystems from "@/app/lib/data/calendar/fetchDateSystems";
import fetchCalendarSettings from "@/app/lib/data/calendar/fetchCalendarSettings";
import readDisplayDateSystemId from "@/app/lib/data/calendar/readDisplayDateSystemId";

/** How many upcoming events the campaign page shows (SPEC-014 §9, 5). */
const UPCOMING_COUNT = 3;

/**
 * The campaign page's tabs (SPEC-037 §5.7, SPEC-039 §5.1), the first the
 * default.
 */
export const CAMPAIGN_TABS = [
  "adventures",
  "calendar",
  "players",
  "notes",
] as const;
export type CampaignTab = (typeof CAMPAIGN_TABS)[number];

type QueryValue = string | string[] | undefined;
const first = (value: QueryValue) => (Array.isArray(value) ? value[0] : value);

/** `?tab=`, anything unknown reading as the adventures. */
export function campaignTabOf(value: QueryValue): CampaignTab {
  const single = first(value);
  return CAMPAIGN_TABS.find((tab) => tab === single) ?? "adventures";
}

/** `?page=`, anything that is not a page number reading as the first. */
function pageOf(value: QueryValue): number {
  const page = Number(first(value));
  return Number.isInteger(page) && page > 0 ? page : 1;
}

/** `?note=`, a session note's id; anything else reads as none. */
function noteIdOf(value: QueryValue): number | null {
  const id = Number(first(value));
  return Number.isInteger(id) && id > 0 ? id : null;
}

/**
 * The date systems and the moon for the current-day widget, and the next
 * events after `today` (none, and no event read, while no today is set).
 */
async function readCalendar(campaignId: number, today: number | null) {
  const [systems, preferredId, settings, events] = await Promise.all([
    fetchDateSystems(),
    readDisplayDateSystemId(),
    fetchCalendarSettings(),
    today === null ? null : fetchCampaignEvents(campaignId),
  ]);
  const displaySystem = resolveDisplayDateSystem(systems, preferredId);
  if (displaySystem === undefined) return null;
  return {
    systems,
    displaySystem,
    moonReferenceDay: settings.moonNewMoonDay,
    upcoming:
      events === null || today === null
        ? null
        : upcomingEvents(events, today, UPCOMING_COUNT),
  };
}

interface CampaignPageCampaign {
  id: number;
  currentDay: number | null;
  adventures: readonly { id: number }[];
}

/**
 * Everything the campaign page reads besides the campaign: scene progress
 * per adventure, the calendar, the players, the campaigns a copy may go to
 * and, on the "Note" tab only, one page of the session diary.
 */
export default async function loadCampaignPage(
  campaign: CampaignPageCampaign,
  system: GameSystem,
  query: Record<string, QueryValue>,
  tab: CampaignTab
) {
  const [progress, calendar, players, destinations, sessionNotes] =
    await Promise.all([
      fetchAdventureSceneProgress(
        campaign.adventures.map((adventure) => adventure.id)
      ),
      readCalendar(campaign.id, campaign.currentDay),
      fetchCampaignPlayers(campaign.id),
      // Reads through `activeCampaigns`: an archived campaign is no destination.
      fetchCampaigns(system),
      tab === "notes"
        ? fetchSessionNotes(
            campaign.id,
            pageOf(query.page),
            noteIdOf(query.note)
          )
        : null,
    ]);
  return { progress, calendar, players, destinations, sessionNotes };
}

export type CampaignPageData = Awaited<ReturnType<typeof loadCampaignPage>>;
