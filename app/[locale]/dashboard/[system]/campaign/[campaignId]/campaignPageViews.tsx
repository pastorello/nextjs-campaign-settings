/** The campaign page's parts, read off the loaded page (`ViewContext`). */
import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { dashboardPath } from "@/i18n/dashboardPath";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import type fetchCampaignById from "@/app/lib/data/campaigns/fetchCampaignById";
import type {
  CampaignPageData,
  CampaignTab,
} from "@/app/lib/data/campaigns/loadCampaignPage";
import CampaignActions from "@/app/features/campaigns/CampaignActions";
import CampaignHeader from "@/app/features/campaigns/CampaignHeader";
import TodayWidget from "@/app/features/calendar/TodayWidget";
import Card from "@/app/components/cards/Card";
import { Eyebrow } from "@/app/components/typography/Eyebrow";

type Campaign = NonNullable<Awaited<ReturnType<typeof fetchCampaignById>>>;
type Translator = Awaited<ReturnType<typeof getTranslations>>;

export interface ViewContext {
  campaign: Campaign;
  data: CampaignPageData;
  system: GameSystem;
  t: Translator;
  tabHref: (key: CampaignTab) => string;
}

/** The breadcrumb, the archived banner, the header and its actions. */
export function campaignTop({ campaign, system, t }: ViewContext) {
  return (
    <>
      <nav
        aria-label={t("campaign.page.breadcrumb")}
        className="text-ink-muted"
      >
        <Link
          href={dashboardPath(system, "/campaign")}
          className="text-accent underline"
        >
          {t("campaign.page.campaigns")}
        </Link>{" "}
        / <span aria-current="page">{campaign.title}</span>
      </nav>
      {campaign.archivedAt && (
        <p
          role="status"
          data-testid="archived-banner"
          className="rounded-md border border-ornament bg-surface-alt p-3 text-sm text-ink"
        >
          {t("campaign.archive.banner")}
        </p>
      )}
      <div>
        <CampaignHeader campaign={campaign} />
        <CampaignActions
          campaignId={campaign.id}
          isArchived={campaign.archivedAt !== null}
          system={system}
        />
      </div>
    </>
  );
}

/** The side column beside every tab: the current day and the players. */
export function campaignAside({ campaign, data, t, tabHref }: ViewContext) {
  const { calendar, players } = data;
  return (
    <>
      {calendar && (
        <TodayWidget
          campaignId={campaign.id}
          today={{
            currentDay: campaign.currentDay,
            currentHour: campaign.currentHour,
            temperature: campaign.temperature,
            environment: campaign.environment,
            weatherSeed: campaign.weatherSeed,
          }}
          systems={calendar.systems}
          displaySystem={calendar.displaySystem}
          moonReferenceDay={calendar.moonReferenceDay}
        />
      )}
      <Card
        isCompact
        className="flex flex-col gap-2"
        data-testid="players-summary"
      >
        <div className="flex items-baseline justify-between gap-3">
          <Eyebrow as="h2">{t("campaign.players.title")}</Eyebrow>
          <Link
            href={tabHref("players")}
            className="text-accent hover:underline"
          >
            {t("campaign.page.managePlayers")}
          </Link>
        </div>
        <p className="font-semibold">
          {t("campaign.page.playersCount", { count: players.members.length })}
        </p>
        {players.members.length > 0 && (
          <ul className="flex flex-col gap-1 text-ink-muted">
            {players.members.map((member) => (
              <li key={member.id}>{member.name}</li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
