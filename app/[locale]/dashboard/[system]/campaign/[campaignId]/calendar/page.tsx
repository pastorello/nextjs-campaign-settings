import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Metadata } from "next";

import { redirect } from "@/i18n/navigation";
import { dashboardPath } from "@/i18n/dashboardPath";
import { isGameSystem } from "@/app/lib/definitions/GameSystem";
import { parseMonthGridParams } from "@/app/lib/calendar/parseMonthGridParams";
import fetchCampaignById from "@/app/lib/data/campaigns/fetchCampaignById";
import fetchDisplayDateSystems from "@/app/lib/data/calendar/fetchDisplayDateSystems";
import loadCampaignCalendarList from "@/app/lib/data/calendar/loadCampaignCalendarList";
import loadCampaignCalendarMonth from "@/app/lib/data/calendar/loadCampaignCalendarMonth";
import positiveIdParam from "@/app/lib/utils/positiveIdParam";
import type CalendarMonth from "@/app/lib/calendar/CalendarMonth";
import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import LinkedRow from "@/app/lib/definitions/interfaces/calendar/LinkedRow";
import CampaignCalendarHeader from "@/app/features/calendar/CampaignCalendarHeader";
import CampaignCalendarList from "@/app/features/calendar/CampaignCalendarList";
import CampaignMonthGrid from "@/app/features/calendar/CampaignMonthGrid";
import MonthGridNavigation from "@/app/features/calendar/MonthGridNavigation";
import ResolvedRecordLinks from "@/app/features/richText/ResolvedRecordLinks";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("calendar.campaign.page");
  return { title: t("title") };
}

/**
 * The campaign calendar (SPEC-014 §5.5–5.7, T6): the campaign's current
 * day, and its events as a chronological list — filtered by adventure,
 * past ones dimmed, today's highlighted — beside the world history of the
 * same years, shown read-only. Only the route system's campaign is shown
 * (SPEC-018 T3, as the campaign page does): under another system's URL it
 * redirects to the campaign's own, and an unknown or malformed id is a 404
 * (SPEC-032 T3 — the calendar of the campaign in the address, not the
 * system's first).
 *
 * The month grid is the default view (SPEC-037 T5),
 * `?view=list` the chronological list; what each reads is
 * `loadCampaignCalendarMonth` / `loadCampaignCalendarList`.
 */
export default async function CampaignCalendarPage(
  props: PageProps<"/[locale]/dashboard/[system]/campaign/[campaignId]/calendar">
) {
  const { campaignId, system, locale } = await props.params;
  if (!isGameSystem(system)) notFound();

  const id = positiveIdParam(campaignId);
  if (id === null) notFound();

  const campaign = await fetchCampaignById(id);
  if (!campaign) notFound();

  if (campaign.system !== system) {
    redirect({
      href: dashboardPath(campaign.system, `/campaign/${id}/calendar`),
      locale,
    });
  }

  const searchParams = await props.searchParams;
  const { systems, displaySystem } = await fetchDisplayDateSystems();

  const adventures = campaign.adventures.map(({ id, title }) => ({
    id,
    name: title,
  }));
  // Another campaign's adventure (a URL kept across a system switch) is
  // not a filter this calendar can apply: it reads as "all".
  const requested = positiveIdParam(searchParams.adventure);
  const adventureId = adventures.some(({ id }) => id === requested)
    ? requested
    : null;

  const grid = parseMonthGridParams(searchParams);
  const context: ViewContext = {
    campaign,
    adventures,
    adventureId,
    systems,
    displaySystem,
  };
  const { records, body } =
    grid.view === "grid"
      ? await monthView(context, grid.month)
      : await listView(context);
  return (
    <ResolvedRecordLinks
      values={records.map(({ description }) => description)}
      system={system}
    >
      <div>
        <CampaignCalendarHeader
          system={system}
          campaign={campaign}
          systems={systems}
          displaySystem={displaySystem}
          adventures={adventures}
          adventureId={adventureId}
          view={grid.view}
        />
        {body}
      </div>
    </ResolvedRecordLinks>
  );
}

interface ViewContext {
  campaign: { id: number; currentDay: number | null };
  adventures: LinkedRow[];
  adventureId: number | null;
  systems: DateSystem[];
  displaySystem: DateSystem;
}

async function monthView(
  { campaign, adventures, adventureId, systems, displaySystem }: ViewContext,
  requested: CalendarMonth | null
) {
  const { month, events, history, scenes, moonReferenceDay } =
    await loadCampaignCalendarMonth(
      campaign,
      adventureId,
      requested,
      displaySystem
    );
  return {
    records: [...events, ...history],
    body: (
      <>
        <MonthGridNavigation
          month={month}
          systems={systems}
          displaySystem={displaySystem}
          today={campaign.currentDay}
        />
        <CampaignMonthGrid
          campaignId={campaign.id}
          month={month}
          events={events}
          history={history}
          today={campaign.currentDay}
          moonReferenceDay={moonReferenceDay}
          systems={systems}
          displaySystem={displaySystem}
          ownerOptions={{ adventures, scenes }}
        />
      </>
    ),
  };
}

async function listView(context: ViewContext) {
  const { campaign, adventures, adventureId, systems, displaySystem } = context;
  const { events, history, scenes } = await loadCampaignCalendarList(
    campaign,
    adventureId
  );
  return {
    records: [...events, ...history],
    body: (
      <CampaignCalendarList
        campaignId={campaign.id}
        events={events}
        history={history}
        today={campaign.currentDay}
        systems={systems}
        displaySystem={displaySystem}
        ownerOptions={{ adventures, scenes }}
      />
    ),
  };
}
