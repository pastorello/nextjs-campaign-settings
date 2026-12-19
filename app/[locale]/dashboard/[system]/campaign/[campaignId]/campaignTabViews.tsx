import type { ReactNode } from "react";

import { Link } from "@/i18n/navigation";
import { dashboardPath } from "@/i18n/dashboardPath";
import type { CampaignTab } from "@/app/lib/data/campaigns/loadCampaignPage";
import AdventureLadder from "@/app/features/campaigns/AdventureLadder";
import CampaignPlayersSection from "@/app/features/campaigns/CampaignPlayers";
import CampaignNotes from "@/app/features/campaigns/CampaignNotes";
import SessionNoteList from "@/app/features/campaigns/SessionNoteList";
import UpcomingEvents from "@/app/features/calendar/UpcomingEvents";

import type { ViewContext } from "./campaignPageViews";

/** Each tab's content. */
export const TAB_VIEWS: Record<CampaignTab, (view: ViewContext) => ReactNode> =
  {
    adventures: ({ campaign, data }) => (
      <AdventureLadder
        campaignId={campaign.id}
        adventures={campaign.adventures}
        progress={data.progress}
        copyDestinations={data.destinations.map(({ id, title }) => ({
          id,
          title,
        }))}
      />
    ),
    calendar: ({ campaign, data, system, t }) => (
      <div className="flex flex-col gap-4">
        <Link
          href={dashboardPath(system, `/campaign/${campaign.id}/calendar`)}
          className="self-start text-accent underline"
        >
          {t("calendar.campaign.link")}
        </Link>
        {data.calendar?.upcoming && (
          <UpcomingEvents
            upcoming={data.calendar.upcoming}
            displaySystem={data.calendar.displaySystem}
            campaignId={campaign.id}
            system={system}
          />
        )}
      </div>
    ),
    players: ({ campaign, data }) => (
      <CampaignPlayersSection campaignId={campaign.id} players={data.players} />
    ),
    notes: ({ campaign, data: { sessionNotes, calendar } }) => (
      <div className="flex flex-col gap-8">
        <div data-testid="campaign-notes-section">
          <CampaignNotes campaignId={campaign.id} notes={campaign.notes} />
        </div>
        {sessionNotes && (
          <SessionNoteList
            campaignId={campaign.id}
            notes={sessionNotes.notes}
            total={sessionNotes.total}
            pageCount={sessionNotes.pageCount}
            openNoteId={sessionNotes.openNoteId}
            currentDay={campaign.currentDay}
            adventureOptions={campaign.adventures.map(({ id, title }) => ({
              value: id,
              label: title,
            }))}
            systems={calendar?.systems ?? []}
            displaySystem={calendar?.displaySystem}
          />
        )}
      </div>
    ),
  };
