import { Eyebrow } from "@/app/components/typography/Eyebrow";
import { useTranslations } from "next-intl";

import type GameSystem from "@/app/lib/definitions/GameSystem";
import type DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import type { NextSession } from "@/app/lib/data/campaigns/fetchNextSession";
import { dashboardPath } from "@/i18n/dashboardPath";
import NextSessionFacts from "./NextSessionFacts";
import NextSessionLinks from "./NextSessionLinks";
import EmptyState from "@/app/components/feedback/EmptyState";
import Card from "@/app/components/cards/Card";
import { displayFont } from "@/app/styles/fonts";
import { ButtonLink } from "@/app/components/buttons/ButtonLink";

/**
 * The overview's lead card (SPEC-037 §5.7): the next session of the most
 * recently updated campaign — its adventure in preparation, the campaign's
 * "today", the adventure's scenes and the table — with the way into the
 * adventure and the calendar. Without a campaign it is an empty state
 * that offers to create one. A DM's only: the page decides.
 */
export default function NextSessionCard({
  session,
  system,
  dateSystem,
}: {
  session: NextSession | null;
  system: GameSystem;
  /** The system dates are read in; `null` hides the date. */
  dateSystem: DateSystem | null;
}) {
  const t = useTranslations("common.dashboard.nextSession");
  const tStatus = useTranslations("adventure.statuses");

  if (!session) {
    return (
      <EmptyState
        title={t("emptyTitle")}
        description={t("emptyDescription")}
        action={
          <ButtonLink href={dashboardPath(system, "/campaign")}>
            {t("emptyAction")}
          </ButtonLink>
        }
      />
    );
  }

  const { adventure } = session;

  return (
    <Card
      as="section"
      isFeatured
      aria-labelledby="next-session-title"
      className="flex flex-col gap-5"
      data-testid="next-session"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <Eyebrow>{t("eyebrow")}</Eyebrow>
          <h2
            id="next-session-title"
            className={`${displayFont.className} text-2xl font-bold`}
          >
            {session.campaignTitle}
          </h2>
          <p className="text-ink-muted">
            {adventure
              ? `${t("adventureOf", {
                  position: adventure.position,
                  count: session.adventureCount,
                })} · ${adventure.title}`
              : t("noAdventure")}
          </p>
        </div>
        {adventure && (
          <span className="inline-flex min-h-8 items-center rounded-full border border-rule-strong bg-surface px-3 text-sm font-semibold">
            {tStatus(adventure.status)}
          </span>
        )}
      </div>
      <NextSessionFacts session={session} dateSystem={dateSystem} />
      <NextSessionLinks session={session} system={system} />
    </Card>
  );
}
