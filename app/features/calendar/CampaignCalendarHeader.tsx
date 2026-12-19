import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { dashboardPath } from "@/i18n/dashboardPath";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import type { CalendarView } from "@/app/lib/calendar/parseMonthGridParams";
import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import LinkedRow from "@/app/lib/definitions/interfaces/calendar/LinkedRow";
import PageHeader from "@/app/components/typography/PageHeader";
import CalendarViewSwitch from "./CalendarViewSwitch";
import CampaignCalendarFilters from "./CampaignCalendarFilters";
import CurrentDayForm from "./CurrentDayForm";
import DateSystemToggle from "./DateSystemToggle";

/**
 * The top of the campaign calendar, the same in both views: back to the
 * campaign, the title and the date-system toggle, the current day, the
 * adventure filter and the list/grid switch.
 */
export default function CampaignCalendarHeader({
  system,
  campaign,
  systems,
  displaySystem,
  adventures,
  adventureId,
  view,
}: {
  system: GameSystem;
  campaign: { id: number; currentDay: number | null };
  systems: readonly DateSystem[];
  displaySystem: DateSystem;
  adventures: LinkedRow[];
  adventureId: number | null;
  view: CalendarView;
}) {
  const t = useTranslations("calendar.campaign");
  return (
    <>
      <Link
        href={dashboardPath(system, `/campaign/${campaign.id}`)}
        className="mb-2 inline-block text-sm text-accent underline"
      >
        {t("backToCampaign")}
      </Link>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <PageHeader>{t("page.title")}</PageHeader>
        <DateSystemToggle systems={systems} selectedId={displaySystem.id} />
      </div>
      <CurrentDayForm
        campaignId={campaign.id}
        systems={systems}
        currentDay={campaign.currentDay}
        displaySystem={displaySystem}
      />
      <CampaignCalendarFilters
        adventureId={adventureId}
        adventures={adventures}
      />
      <CalendarViewSwitch view={view} />
    </>
  );
}
