import { getTranslations } from "next-intl/server";
import { Metadata } from "next";
import { notFound } from "next/navigation";

import { redirect } from "@/i18n/navigation";
import { dashboardPath } from "@/i18n/dashboardPath";
import getViewer from "@/app/lib/auth/getViewer";
import { resolveDisplayDateSystem } from "@/app/lib/calendar/resolveDisplayDateSystem";
import fetchDateSystems from "@/app/lib/data/calendar/fetchDateSystems";
import readDisplayDateSystemId from "@/app/lib/data/calendar/readDisplayDateSystemId";
import fetchPlayerDiary from "@/app/lib/data/campaigns/fetchPlayerDiary";
import { isGameSystem } from "@/app/lib/definitions/GameSystem";
import PlayerDiary from "@/app/features/campaigns/PlayerDiary";
import EmptyState from "@/app/components/feedback/EmptyState";
import ResolvedRecordLinks from "@/app/features/richText/ResolvedRecordLinks";
import PageHeader from "@/app/components/typography/PageHeader";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("sessionNote.diary");
  return { title: t("title") };
}

/** A positive whole number from the query, or `fallback`. */
function positiveOf<T>(value: string | string[] | undefined, fallback: T) {
  const number = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
}

/**
 * The player's "Diario" (SPEC-039 §5.4, T3b): the session diary of the
 * campaign they are viewing, read-only, only the entries the DM shared.
 * `fetchPlayerDiary` scopes the read to the viewer's campaign server-side;
 * the entries' record links resolve under the player's scope, so a link
 * to a record they cannot read is plain text (§5.4.2).
 *
 * `?page=` pages it; `?note=<id>` opens the page holding that entry, in
 * full (the link "Citato nelle sessioni" uses, T4).
 *
 * The DM keeps the diary on the campaign's "Note" tab, so a DM here goes
 * to the campaign list. A player in no campaign has no diary: an empty
 * state says so. A campaign of another system opens under its own.
 */
export default async function DiaryPage({
  params,
  searchParams,
}: PageProps<"/[locale]/dashboard/[system]/diary">) {
  const { system, locale } = await params;
  // `[system]/layout.tsx` has already 404ed this; the guard narrows the type.
  if (!isGameSystem(system)) notFound();

  const viewer = await getViewer();
  if (viewer?.kind === "dm") {
    redirect({ href: dashboardPath(system, "/campaign"), locale });
  }

  const query = await searchParams;
  const noteId = positiveOf(query.note, null);
  const [t, diary] = await Promise.all([
    getTranslations("sessionNote.diary"),
    fetchPlayerDiary({ page: positiveOf(query.page, 1), noteId }),
  ]);

  if (!diary) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader>{t("title")}</PageHeader>
        <EmptyState
          title={t("noCampaignTitle")}
          description={t("noCampaignDescription")}
        />
      </div>
    );
  }

  if (diary.campaign.system !== system) {
    const search = noteId === null ? "" : `?note=${noteId}`;
    redirect({
      href: `${dashboardPath(diary.campaign.system, "/diary")}${search}`,
      locale,
    });
  }

  const [systems, preferredId] = await Promise.all([
    fetchDateSystems(),
    readDisplayDateSystemId(),
  ]);

  return (
    <ResolvedRecordLinks
      values={diary.notes.map((note) => note.body)}
      system={system}
    >
      <div className="flex flex-col gap-6">
        <PageHeader
          subtitle={t("subtitle", { campaign: diary.campaign.title })}
        >
          {t("title")}
        </PageHeader>
        <PlayerDiary
          notes={diary.notes}
          pageCount={diary.pageCount}
          focusId={diary.focusId}
          displaySystem={resolveDisplayDateSystem(systems, preferredId)}
        />
      </div>
    </ResolvedRecordLinks>
  );
}
