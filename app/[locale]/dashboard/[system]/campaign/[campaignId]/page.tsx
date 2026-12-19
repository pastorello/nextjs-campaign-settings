import { getTranslations } from "next-intl/server";
import { Metadata } from "next";
import { notFound } from "next/navigation";

import { redirect } from "@/i18n/navigation";
import { dashboardPath } from "@/i18n/dashboardPath";
import { isGameSystem } from "@/app/lib/definitions/GameSystem";
import fetchCampaignById from "@/app/lib/data/campaigns/fetchCampaignById";
import loadCampaignPage, {
  CAMPAIGN_TABS,
  campaignTabOf,
} from "@/app/lib/data/campaigns/loadCampaignPage";
import ResolvedRecordLinks from "@/app/features/richText/ResolvedRecordLinks";
import DetailLayout from "@/app/components/layout/DetailLayout";
import TabNav from "@/app/components/navigation/TabNav";

import {
  campaignAside,
  campaignTop,
  type ViewContext,
} from "./campaignPageViews";
import { TAB_VIEWS } from "./campaignTabViews";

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
  const data = await loadCampaignPage(campaign, system, query, tab);

  const pagePath = dashboardPath(system, `/campaign/${campaign.id}`);
  const view: ViewContext = {
    campaign,
    data,
    system,
    t,
    tabHref: (key) =>
      key === "adventures" ? pagePath : `${pagePath}?tab=${key}`,
  };

  // The synopsis and the notes are formatted text (SPEC-019 T5, SPEC-039),
  // shown read-only and opened by their editors; the upcoming events show
  // titles only.
  return (
    <ResolvedRecordLinks
      values={[
        campaign.synopsis,
        campaign.notes,
        ...(data.sessionNotes?.notes.map((note) => note.body) ?? []),
      ]}
      system={system}
    >
      <div className="flex flex-col gap-6">
        {campaignTop(view)}
        <TabNav
          label={t("campaign.tabs.label")}
          current={tab}
          items={CAMPAIGN_TABS.map((key) => ({
            key,
            label: t(`campaign.tabs.${key}`),
            href: view.tabHref(key),
          }))}
        />
        <DetailLayout
          aside={campaignAside(view)}
          asideLabel={t("campaign.page.aside")}
        >
          {TAB_VIEWS[tab](view)}
        </DetailLayout>
      </div>
    </ResolvedRecordLinks>
  );
}
