import { getTranslations } from "next-intl/server";
import { Eyebrow } from "@/app/components/typography/Eyebrow";
import { Metadata } from "next";
import { notFound } from "next/navigation";

import { Link, redirect } from "@/i18n/navigation";
import { dashboardPath } from "@/i18n/dashboardPath";
import { isGameSystem } from "@/app/lib/definitions/GameSystem";
import { resolveDisplayDateSystem } from "@/app/lib/calendar/resolveDisplayDateSystem";
import { upcomingEvents } from "@/app/lib/calendar/upcomingEvents";
import fetchCampaigns from "@/app/lib/data/campaigns/fetchCampaigns";
import fetchCampaignById from "@/app/lib/data/campaigns/fetchCampaignById";
import fetchAdventureSceneProgress from "@/app/lib/data/campaigns/fetchAdventureSceneProgress";
import fetchCampaignPlayers from "@/app/lib/data/campaigns/fetchCampaignPlayers";
import fetchCampaignEvents from "@/app/lib/data/calendar/fetchCampaignEvents";
import fetchDateSystems from "@/app/lib/data/calendar/fetchDateSystems";
import fetchCalendarSettings from "@/app/lib/data/calendar/fetchCalendarSettings";
import readDisplayDateSystemId from "@/app/lib/data/calendar/readDisplayDateSystemId";
import CampaignActions from "@/app/features/campaigns/CampaignActions";
import CampaignHeader from "@/app/features/campaigns/CampaignHeader";
import AdventureLadder from "@/app/features/campaigns/AdventureLadder";
import CampaignPlayersSection from "@/app/features/campaigns/CampaignPlayers";
import CampaignNotes from "@/app/features/campaigns/CampaignNotes";
import SessionNoteList from "@/app/features/campaigns/SessionNoteList";
import fetchSessionNotes from "@/app/lib/data/campaigns/fetchSessionNotes";
import UpcomingEvents from "@/app/features/calendar/UpcomingEvents";
import TodayWidget from "@/app/features/calendar/TodayWidget";
import ResolvedRecordLinks from "@/app/features/richText/ResolvedRecordLinks";
import Card from "@/app/components/cards/Card";
import DetailLayout from "@/app/components/layout/DetailLayout";
import TabNav from "@/app/components/navigation/TabNav";

/** How many upcoming events the campaign page shows (SPEC-014 §9, 5). */
const UPCOMING_COUNT = 3;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("campaign.page");
  return { title: t("title") };
}

/**
 * A campaign's page (SPEC-013 §5.1/§5.2, T7; SPEC-032 §5.2): the campaign's
 * own fields plus its adventure ladder, for the campaign in the address.
 * Outside the metadata layer (ADR-0011) — bespoke components under
 * `app/features/campaigns/`.
 *
 * A campaign opens under its own system (SPEC-018 T3, as the adventure
 * page does): under another system's URL it redirects to its own, keeping
 * the locale. An unknown or malformed id is a 404.
 *
 * Links to the campaign calendar, and shows the next three events coming
 * up after the campaign's current day (SPEC-014 §5.5, T6) — nothing, and
 * no calendar read, while no current day is set.
 *
 * An archived campaign (§5.6) opens as any other, under a banner that says
 * so, with "Riattiva" in place of "Archivia"; nothing in it is read-only.
 *
 * Ends with the campaign's players, its group (SPEC-022 T5).
 *
 * Under the header sits the campaign's current day (SPEC-036): date, hour,
 * light, moon, zodiac, climate and weather, managed in a modal.
 *
 * SPEC-037 T5 lays it out as tabs (`?tab=`): the adventures (the default),
 * the calendar (its link and the upcoming events) and the players. The
 * current day and a summary of the players sit in a side column beside
 * every tab.
 *
 * SPEC-039 T2 adds the "Note" tab (`?tab=notes`): the campaign's own
 * notes, DM-only like the whole page, edited in place. T3 puts the
 * session diary under them, paged through `?page=`. T4's "Citato nelle
 * sessioni" links to one entry with `?note=`: its page, shown open.
 */
export default async function CampaignPage({
  params,
  searchParams,
}: PageProps<"/[locale]/dashboard/[system]/campaign/[campaignId]">) {
  const { campaignId, system, locale } = await params;
  // `[system]/layout.tsx` has already 404ed this; the guard narrows the type.
  if (!isGameSystem(system)) notFound();

  const id = Number(campaignId);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const campaign = await fetchCampaignById(id);
  if (!campaign) notFound();

  if (campaign.system !== system) {
    redirect({
      href: dashboardPath(campaign.system, `/campaign/${id}`),
      locale,
    });
  }

  const query = await searchParams;
  const tab = campaignTabOf(query.tab);
  const t = await getTranslations();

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

  const pagePath = dashboardPath(system, `/campaign/${campaign.id}`);
  const tabHref = (key: CampaignTab) =>
    key === "adventures" ? pagePath : `${pagePath}?tab=${key}`;

  const aside = (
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

  // The synopsis and the notes are formatted text (SPEC-019 T5, SPEC-039),
  // shown read-only and opened by their editors; the upcoming events show
  // titles only.
  return (
    <ResolvedRecordLinks
      values={[
        campaign.synopsis,
        campaign.notes,
        ...(sessionNotes?.notes.map((note) => note.body) ?? []),
      ]}
      system={system}
    >
      <div className="flex flex-col gap-6">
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
        <TabNav
          label={t("campaign.tabs.label")}
          current={tab}
          items={CAMPAIGN_TABS.map((key) => ({
            key,
            label: t(`campaign.tabs.${key}`),
            href: tabHref(key),
          }))}
        />
        <DetailLayout aside={aside} asideLabel={t("campaign.page.aside")}>
          {tab === "adventures" && (
            <AdventureLadder
              campaignId={campaign.id}
              adventures={campaign.adventures}
              progress={progress}
              copyDestinations={destinations.map(({ id, title }) => ({
                id,
                title,
              }))}
            />
          )}
          {tab === "calendar" && (
            <div className="flex flex-col gap-4">
              <Link
                href={dashboardPath(
                  system,
                  `/campaign/${campaign.id}/calendar`
                )}
                className="self-start text-accent underline"
              >
                {t("calendar.campaign.link")}
              </Link>
              {calendar?.upcoming && (
                <UpcomingEvents
                  upcoming={calendar.upcoming}
                  displaySystem={calendar.displaySystem}
                  campaignId={campaign.id}
                  system={system}
                />
              )}
            </div>
          )}
          {tab === "players" && (
            <CampaignPlayersSection
              campaignId={campaign.id}
              players={players}
            />
          )}
          {tab === "notes" && (
            <div className="flex flex-col gap-8">
              <div data-testid="campaign-notes-section">
                <CampaignNotes
                  campaignId={campaign.id}
                  notes={campaign.notes}
                />
              </div>
              {sessionNotes && (
                <SessionNoteList
                  campaignId={campaign.id}
                  notes={sessionNotes.notes}
                  total={sessionNotes.total}
                  pageCount={sessionNotes.pageCount}
                  openNoteId={sessionNotes.openNoteId}
                  currentDay={campaign.currentDay}
                  adventureOptions={campaign.adventures.map(
                    ({ id, title }) => ({ value: id, label: title })
                  )}
                  systems={calendar?.systems ?? []}
                  displaySystem={calendar?.displaySystem}
                />
              )}
            </div>
          )}
        </DetailLayout>
      </div>
    </ResolvedRecordLinks>
  );
}

/**
 * The campaign page's tabs (SPEC-037 §5.7, SPEC-039 §5.1), the first the
 * default.
 */
const CAMPAIGN_TABS = ["adventures", "calendar", "players", "notes"] as const;
type CampaignTab = (typeof CAMPAIGN_TABS)[number];

/** `?tab=`, anything unknown reading as the adventures. */
function campaignTabOf(value: string | string[] | undefined): CampaignTab {
  const single = Array.isArray(value) ? value[0] : value;
  return CAMPAIGN_TABS.find((tab) => tab === single) ?? "adventures";
}

/** `?page=`, anything that is not a page number reading as the first. */
/** `?note=`, a session note's id; anything else reads as none. */
function noteIdOf(value: string | string[] | undefined): number | null {
  const id = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function pageOf(value: string | string[] | undefined): number {
  const page = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(page) && page > 0 ? page : 1;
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
