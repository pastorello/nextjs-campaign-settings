import { CalendarDaysIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import type GameSystem from "@/app/lib/definitions/GameSystem";
import type { NextSession } from "@/app/lib/data/campaigns/fetchNextSession";
import { dashboardPath } from "@/i18n/dashboardPath";
import { ButtonLink } from "@/app/components/buttons/ButtonLink";

/** The way into the adventure (or the campaign) and the calendar. */
export default function NextSessionLinks({
  session,
  system,
}: {
  session: NextSession;
  system: GameSystem;
}) {
  const t = useTranslations("common.dashboard.nextSession");
  const { adventure } = session;
  const campaignPath = dashboardPath(system, `/campaign/${session.campaignId}`);
  return (
    <div className="flex flex-wrap gap-3">
      {adventure ? (
        <ButtonLink href={dashboardPath(system, `/adventure/${adventure.id}`)}>
          {t("openAdventure")}
        </ButtonLink>
      ) : (
        <ButtonLink href={campaignPath}>{t("openCampaign")}</ButtonLink>
      )}
      <ButtonLink href={`${campaignPath}/calendar`} variant="secondary">
        <CalendarDaysIcon aria-hidden="true" className="mr-2 size-5" />
        {t("calendar")}
      </ButtonLink>
      {adventure && (
        <ButtonLink href={campaignPath} variant="ghost">
          {t("openCampaign")}
        </ButtonLink>
      )}
    </div>
  );
}
