import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Metadata } from "next";

import { isGameSystem } from "@/app/lib/definitions/GameSystem";
import { monthOf } from "@/app/lib/calendar/monthOf";
import { monthRange } from "@/app/lib/calendar/monthRange";
import { parseMonthGridParams } from "@/app/lib/calendar/parseMonthGridParams";
import type CalendarMonth from "@/app/lib/calendar/CalendarMonth";
import fetchCalendarSettings from "@/app/lib/data/calendar/fetchCalendarSettings";
import fetchDisplayDateSystems from "@/app/lib/data/calendar/fetchDisplayDateSystems";
import fetchWorldHistory from "@/app/lib/data/calendar/fetchWorldHistory";
import fetchWorldHistoryMonth from "@/app/lib/data/calendar/fetchWorldHistoryMonth";
import findEdgeEventDay from "@/app/lib/data/calendar/findEdgeEventDay";
import parseWorldHistorySearchParams from "@/app/lib/data/calendar/parseWorldHistorySearchParams";
import worldHistoryWhere from "@/app/lib/data/calendar/worldHistoryWhere";
import fetchFieldOptions from "@/app/lib/data/options/fetchFieldOptions";
import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import WorldHistoryQuery from "@/app/lib/definitions/interfaces/calendar/WorldHistoryQuery";
import type { WorldHistoryLinkOptions } from "@/app/features/calendar/WorldHistoryEventForm";
import CalendarViewSwitch from "@/app/features/calendar/CalendarViewSwitch";
import DateSystemToggle from "@/app/features/calendar/DateSystemToggle";
import MonthGridNavigation from "@/app/features/calendar/MonthGridNavigation";
import WorldHistoryMonthGrid from "@/app/features/calendar/WorldHistoryMonthGrid";
import WorldHistoryFilters from "@/app/features/calendar/WorldHistoryFilters";
import WorldHistoryList from "@/app/features/calendar/WorldHistoryList";
import ListPagination from "@/app/features/records/list/ListPagination";
import PageHeader from "@/app/components/typography/PageHeader";
import ResolvedRecordLinks from "@/app/features/richText/ResolvedRecordLinks";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("calendar.history.page");
  return { title: t("title") };
}

/**
 * World history (SPEC-014 §5.7, T5): the events that belong to no
 * campaign, as a chronological list grouped by year and month, filtered by
 * linked place, NPC, deity or faction, and paged by year. A shared page
 * (ADR-0013): the world is the same under every game system, so it is not
 * a `pagesConfig` catalogue and the system switch keeps its path.
 *
 * Dates are read in the viewer's chosen system (the toggle's cookie), else
 * the world default.
 *
 * The month grid is the default view (SPEC-037 T5); `?view=list` shows the
 * chronological list. The grid shows one month (T7), `?year=&month=` or, absent,
 * the month of the latest event the filters match (else the display
 * system's year 0) — reading only what can fall in that month.
 */
export default async function WorldHistoryPage(
  props: PageProps<"/[locale]/dashboard/[system]/world/history">
) {
  const { system } = await props.params;
  if (!isGameSystem(system)) notFound();

  const searchParams = await props.searchParams;
  const query = parseWorldHistorySearchParams(searchParams);
  const grid = parseMonthGridParams(searchParams);
  const [t, { systems, displaySystem }, zones, npcs, deities, factions] =
    await Promise.all([
      getTranslations("calendar.history.page"),
      fetchDisplayDateSystems(),
      fetchFieldOptions("zone"),
      fetchFieldOptions("npc"),
      fetchFieldOptions("deities"),
      fetchFieldOptions("faction"),
    ]);
  const linkOptions = { zones, npcs, deities, factions };
  const context: ViewContext = { query, systems, displaySystem, linkOptions };
  const { events, body } =
    grid.view === "grid"
      ? await monthView(context, grid.month)
      : await listView(context);
  return (
    <ResolvedRecordLinks
      values={events.map(({ description }) => description)}
      system={system}
    >
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <PageHeader>{t("title")}</PageHeader>
          <DateSystemToggle systems={systems} selectedId={displaySystem.id} />
        </div>
        <WorldHistoryFilters query={query} linkOptions={linkOptions} />
        <CalendarViewSwitch view={grid.view} />
        {body}
      </div>
    </ResolvedRecordLinks>
  );
}

interface ViewContext {
  query: WorldHistoryQuery;
  systems: DateSystem[];
  displaySystem: DateSystem;
  linkOptions: WorldHistoryLinkOptions;
}

/** The month asked for or, absent, the latest matching event's. */
async function monthView(
  { query, systems, displaySystem, linkOptions }: ViewContext,
  requested: CalendarMonth | null
) {
  const month =
    requested ??
    monthOf(
      await findEdgeEventDay(worldHistoryWhere(query), "last"),
      displaySystem
    );
  const { firstDay, lastDay } = monthRange(month);
  const [events, settings] = await Promise.all([
    fetchWorldHistoryMonth(query, firstDay, lastDay),
    fetchCalendarSettings(),
  ]);
  return {
    events,
    body: (
      <>
        <MonthGridNavigation
          month={month}
          systems={systems}
          displaySystem={displaySystem}
        />
        <WorldHistoryMonthGrid
          month={month}
          events={events}
          moonReferenceDay={settings.moonNewMoonDay}
          systems={systems}
          displaySystem={displaySystem}
          linkOptions={linkOptions}
        />
      </>
    ),
  };
}

async function listView(context: ViewContext) {
  const { query, systems, displaySystem, linkOptions } = context;
  const history = await fetchWorldHistory(query);
  return {
    events: history.events,
    body: (
      <>
        <WorldHistoryList
          events={history.events}
          systems={systems}
          displaySystem={displaySystem}
          linkOptions={linkOptions}
        />
        {history.pageCount > 1 && (
          <div className="mt-5 flex w-full justify-center">
            <ListPagination totalPages={history.pageCount} />
          </div>
        )}
      </>
    ),
  };
}
