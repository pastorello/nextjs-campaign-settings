import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import CardWrapper from "@/app/ui/dashboard/cards";
import PageHeader from "@/app/ui/typography/PageHeader";
import { Suspense } from "react";
import { CardsSkeleton } from "@/app/ui/skeletons";
import { isGameSystem } from "@/app/lib/definitions/GameSystem";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import getViewer from "@/app/lib/auth/getViewer";
import { dashboardPath } from "@/i18n/dashboardPath";
import { getPathname, redirect } from "@/i18n/navigation";
import fetchNextSession from "@/app/lib/data/campaigns/fetchNextSession";
import fetchDateSystems from "@/app/lib/data/calendar/fetchDateSystems";
import readDisplayDateSystemId from "@/app/lib/data/calendar/readDisplayDateSystemId";
import { resolveDisplayDateSystem } from "@/app/lib/calendar/resolveDisplayDateSystem";
import NextSessionCard from "@/app/ui/dashboard/NextSessionCard";
import RecentlyUpdated from "@/app/ui/dashboard/RecentlyUpdated";
import fetchRecentlyUpdated from "@/app/lib/data/search/fetchRecentlyUpdated";
import BaseButton from "@/app/ui/buttons/BaseButton";
import ButtonSize from "@/app/ui/buttons/BaseButton/ButtonSize";
import ButtonVariant from "@/app/ui/buttons/BaseButton/ButtonVariant";
import {
  ArrowDownTrayIcon,
  ArrowUpTrayIcon,
} from "@heroicons/react/24/outline";

// The cards below are live record counts. Without this the page has no dynamic
// input — no searchParams, no cookies — so Next prerenders it at build time and
// the counts freeze at whatever the database held when the build ran. Adding a
// spell would never change the number. It also means the build needs a reachable
// database, which is why CI's build job could not pass.
//
// Every sibling page under /dashboard is dynamic already, but only by accident:
// they read searchParams. This one has to say so.
export const dynamic = "force-dynamic";

export default async function Page(
  props: PageProps<"/[locale]/dashboard/[system]">
) {
  const { locale, system } = await props.params;
  if (!isGameSystem(system)) notFound();

  // SPEC-022 T8c: a player's counts are their campaign's (`fetchCardData`),
  // so the overview is theirs too, under that campaign's system. One whose
  // other campaign plays this system is sent to the one they are viewing.
  const viewer = await getViewer();
  if (
    viewer?.kind === "player" &&
    viewer.campaign &&
    viewer.campaign.system !== system
  ) {
    redirect({ href: dashboardPath(viewer.campaign.system), locale });
  }

  const t = await getTranslations("common.dashboard");
  const tExport = await getTranslations("common.export");
  const tImport = await getTranslations("common.import");

  // SPEC-037 T5: the overview leads with the next session of the most
  // recently updated campaign. Campaigns are the DM's working material, so a
  // player's overview keeps only the counts.
  // SPEC-038 T4: "Modificati di recente" can name records a player is not
  // shown, so it is the DM's alone too.
  const isDm = viewer?.kind === "dm";
  const [lead, recent] = isDm
    ? await Promise.all([readNextSession(system), fetchRecentlyUpdated(system)])
    : [undefined, []];

  return (
    <main data-testid="dashboard-page" className="flex flex-col gap-8">
      <PageHeader
        subtitle={t("subtitle")}
        actions={
          // SPEC-033: the whole setting as one zip, out (T3) and in (T6),
          // the DM's alone.
          viewer?.kind === "dm" && (
            <>
              <BaseButton
                to={getPathname({
                  href: dashboardPath(system, "/import"),
                  locale,
                })}
                size={ButtonSize.small}
                variant={ButtonVariant.secondary}
              >
                <ArrowUpTrayIcon className="mr-1 h-4 w-4" aria-hidden="true" />
                {tImport("action")}
              </BaseButton>
              <BaseButton
                to={`/api/export?locale=${locale}`}
                download
                size={ButtonSize.small}
                variant={ButtonVariant.secondary}
              >
                <ArrowDownTrayIcon
                  className="mr-1 h-4 w-4"
                  aria-hidden="true"
                />
                {tExport("setting")}
              </BaseButton>
            </>
          )
        }
      >
        {t("title")}
      </PageHeader>
      {lead && (
        <NextSessionCard
          session={lead.session}
          system={system}
          dateSystem={lead.dateSystem}
        />
      )}
      <RecentlyUpdated items={recent} now={new Date()} />
      <section aria-labelledby="overview-world" className="flex flex-col gap-3">
        <h2
          id="overview-world"
          className="font-display text-xl font-bold text-ink"
        >
          {t("world")}
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Suspense fallback={<CardsSkeleton />}>
            <CardWrapper system={system} />
          </Suspense>
        </div>
      </section>
    </main>
  );
}

/** The next session, and the date system its "today" is read in. */
async function readNextSession(system: GameSystem) {
  const [session, systems, preferredId] = await Promise.all([
    fetchNextSession(system),
    fetchDateSystems(),
    readDisplayDateSystemId(),
  ]);
  return {
    session,
    dateSystem: resolveDisplayDateSystem(systems, preferredId) ?? null,
  };
}
