import { getTranslations } from "next-intl/server";
import { Metadata } from "next";
import { notFound } from "next/navigation";

import { isGameSystem } from "@/app/lib/definitions/GameSystem";
import fetchArchivedCampaigns from "@/app/lib/data/campaigns/fetchArchivedCampaigns";
import fetchCampaigns from "@/app/lib/data/campaigns/fetchCampaigns";
import ArchivedCampaigns from "@/app/features/campaigns/ArchivedCampaigns";
import CampaignList from "@/app/features/campaigns/CampaignList";
import NewCampaignButton from "@/app/features/campaigns/NewCampaignButton";
import EmptyState from "@/app/components/feedback/EmptyState";
import PageHeader from "@/app/components/typography/PageHeader";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("campaign.page");
  return { title: t("title") };
}

/**
 * The campaign list (SPEC-032 §5.1): one card per campaign of the route
 * system, each opening its own page, and "Nuova campagna" in the header,
 * which opens the create form in a dialog (SPEC-038 T4). With none, the
 * empty state carries that same button instead. Outside the
 * metadata layer (ADR-0011), like the campaign page.
 *
 * Archived campaigns are not cards: they sit in a collapsed section below
 * the cards, each with its "Riattiva" action (§5.6).
 *
 * A system with one campaign still shows the list; it does not open on
 * its own (§5.1's edge cases).
 */
export default async function CampaignListPage({
  params,
}: PageProps<"/[locale]/dashboard/[system]/campaign">) {
  const { system } = await params;
  // `[system]/layout.tsx` has already 404ed this; the guard narrows the type.
  if (!isGameSystem(system)) notFound();

  const [t, campaigns, archived] = await Promise.all([
    getTranslations("campaign"),
    fetchCampaigns(system),
    fetchArchivedCampaigns(system),
  ]);

  return (
    <div>
      <PageHeader
        className="mb-4"
        actions={campaigns.length > 0 && <NewCampaignButton />}
      >
        {t("page.title")}
      </PageHeader>
      {campaigns.length === 0 ? (
        <EmptyState
          title={t("emptyState.title")}
          description={t("emptyState.description")}
          action={<NewCampaignButton />}
        />
      ) : (
        <CampaignList campaigns={campaigns} system={system} />
      )}
      <ArchivedCampaigns campaigns={archived} system={system} />
    </div>
  );
}
