import "server-only";

import type CalendarMonth from "@/app/lib/calendar/CalendarMonth";
import { monthOf } from "@/app/lib/calendar/monthOf";
import { monthRange } from "@/app/lib/calendar/monthRange";
import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import fetchCalendarSettings from "./fetchCalendarSettings";
import fetchCampaignEvents from "./fetchCampaignEvents";
import fetchCampaignScenes from "./fetchCampaignScenes";
import fetchWorldHistoryBetween from "./fetchWorldHistoryBetween";
import findEdgeEventDay from "./findEdgeEventDay";

/**
 * What the campaign calendar's month grid shows (SPEC-014 T7): the month
 * asked for or, absent, today's month, else the first event's (else the
 * display system's year 0) — and only the events and world history that
 * can fall in it, yearly ones that started earlier included.
 */
export default async function loadCampaignCalendarMonth(
  campaign: { id: number; currentDay: number | null },
  adventureId: number | null,
  requested: CalendarMonth | null,
  displaySystem: DateSystem
) {
  const month =
    requested ??
    monthOf(
      campaign.currentDay ??
        (await findEdgeEventDay(
          {
            campaignId: campaign.id,
            ...(adventureId !== null && { adventureId }),
          },
          "first"
        )),
      displaySystem
    );
  const range = monthRange(month);
  const [events, history, scenes, settings] = await Promise.all([
    fetchCampaignEvents(campaign.id, adventureId, range),
    fetchWorldHistoryBetween(range.firstDay, range.lastDay, true),
    fetchCampaignScenes(campaign.id),
    fetchCalendarSettings(),
  ]);
  return {
    month,
    events,
    history,
    scenes,
    moonReferenceDay: settings.moonNewMoonDay,
  };
}
