import { CalendarDaysIcon } from "@heroicons/react/24/outline";
import { useTranslations } from "next-intl";

import type GameSystem from "@/app/lib/definitions/GameSystem";
import type DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import type { NextSession } from "@/app/lib/data/campaigns/fetchNextSession";
import { dashboardPath } from "@/i18n/dashboardPath";
import BaseButton from "@/app/ui/buttons/BaseButton";
import ButtonVariant from "@/app/ui/buttons/BaseButton/ButtonVariant";
import WorldDate from "@/app/ui/calendar/WorldDate";
import EmptyState from "@/app/ui/components/EmptyState";
import Card from "@/app/ui/containers/Card";
import { dataLabelClass } from "@/app/ui/containers/DataCard";
import { displayFont } from "@/app/ui/fonts";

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
          <BaseButton to={dashboardPath(system, "/campaign")}>
            {t("emptyAction")}
          </BaseButton>
        }
      />
    );
  }

  const { adventure } = session;
  const campaignPath = dashboardPath(system, `/campaign/${session.campaignId}`);

  return (
    <Card
      as="section"
      featured
      aria-labelledby="next-session-title"
      className="flex flex-col gap-5"
      data-testid="next-session"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className={dataLabelClass}>{t("eyebrow")}</p>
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
      <dl className="grid grid-cols-1 gap-4 border-y border-rule py-4 sm:grid-cols-3">
        <div>
          <dt className={dataLabelClass}>{t("worldDate")}</dt>
          <dd className="mt-1 font-semibold">
            {session.currentDay !== null && dateSystem ? (
              <WorldDate
                universalDay={session.currentDay}
                hour={session.currentHour}
                system={dateSystem}
              />
            ) : (
              <span className="font-normal text-ink-muted">{t("noDate")}</span>
            )}
          </dd>
        </div>
        <div>
          <dt className={dataLabelClass}>{t("scenes")}</dt>
          <dd className="mt-1 font-semibold">
            {adventure ? t("sceneCount", { count: adventure.sceneCount }) : "—"}
          </dd>
        </div>
        <div>
          <dt className={dataLabelClass}>{t("players")}</dt>
          <dd className="mt-1 font-semibold">
            {t("party", { partySize: session.partySize })}
          </dd>
          <dd className="text-sm text-ink-muted">
            {t("accounts", { count: session.playerCount })}
          </dd>
        </div>
      </dl>
      <div className="flex flex-wrap gap-3">
        {adventure ? (
          <BaseButton to={dashboardPath(system, `/adventure/${adventure.id}`)}>
            {t("openAdventure")}
          </BaseButton>
        ) : (
          <BaseButton to={campaignPath}>{t("openCampaign")}</BaseButton>
        )}
        <BaseButton
          to={`${campaignPath}/calendar`}
          variant={ButtonVariant.secondary}
        >
          <CalendarDaysIcon aria-hidden="true" className="mr-2 h-5 w-5" />
          {t("calendar")}
        </BaseButton>
        {adventure && (
          <BaseButton to={campaignPath} variant={ButtonVariant.ghost}>
            {t("openCampaign")}
          </BaseButton>
        )}
      </div>
    </Card>
  );
}
