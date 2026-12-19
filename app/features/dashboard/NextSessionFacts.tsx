import { useTranslations } from "next-intl";

import type DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import type { NextSession } from "@/app/lib/data/campaigns/fetchNextSession";
import { Eyebrow } from "@/app/components/typography/Eyebrow";
import WorldDate from "@/app/features/calendar/WorldDate";

/** The next session's world date, scene count and table. */
export default function NextSessionFacts({
  session,
  dateSystem,
}: {
  session: NextSession;
  /** The system dates are read in; `null` hides the date. */
  dateSystem: DateSystem | null;
}) {
  const t = useTranslations("common.dashboard.nextSession");
  const { adventure } = session;
  return (
    <dl className="grid grid-cols-1 gap-4 border-y border-rule py-4 sm:grid-cols-3">
      <div>
        <Eyebrow as="dt">{t("worldDate")}</Eyebrow>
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
        <Eyebrow as="dt">{t("scenes")}</Eyebrow>
        <dd className="mt-1 font-semibold">
          {adventure ? t("sceneCount", { count: adventure.sceneCount }) : "—"}
        </dd>
      </div>
      <div>
        <Eyebrow as="dt">{t("players")}</Eyebrow>
        <dd className="mt-1 font-semibold">
          {t("party", { partySize: session.partySize })}
        </dd>
        <dd className="text-sm text-ink-muted">
          {t("accounts", { count: session.playerCount })}
        </dd>
      </div>
    </dl>
  );
}
