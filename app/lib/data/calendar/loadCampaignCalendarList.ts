import "server-only";

import { yearSpan } from "@/app/lib/calendar/yearSpan";
import { yearlyOccurrencesIn } from "@/app/lib/calendar/yearlyOccurrencesIn";
import fetchCampaignEvents from "./fetchCampaignEvents";
import fetchCampaignScenes from "./fetchCampaignScenes";
import fetchWorldHistoryBetween from "./fetchWorldHistoryBetween";

/**
 * What the campaign calendar's list shows (SPEC-014 T6): the campaign's
 * events, and the world history of every whole year they and the current
 * day fall in (`yearSpan`), since the list is grouped by year. A yearly
 * world history event is listed in every year shown, as the grid does (T9).
 */
export default async function loadCampaignCalendarList(
  campaign: { id: number; currentDay: number | null },
  adventureId: number | null
) {
  const [events, scenes] = await Promise.all([
    fetchCampaignEvents(campaign.id, adventureId),
    fetchCampaignScenes(campaign.id),
  ]);
  const span = yearSpan([
    ...events.flatMap(({ startDay, endDay }) => [startDay, endDay ?? startDay]),
    ...(campaign.currentDay === null ? [] : [campaign.currentDay]),
  ]);
  const history = span
    ? yearlyOccurrencesIn(
        await fetchWorldHistoryBetween(span.firstDay, span.lastDay, true),
        span.firstDay,
        span.lastDay
      )
    : [];
  return { events, history, scenes };
}
