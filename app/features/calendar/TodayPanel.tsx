"use client";

import { useTranslations } from "next-intl";

import campaignCalendarMeta from "@/app/lib/config/calendar/campaignCalendarMeta";
import CampaignToday from "@/app/lib/definitions/interfaces/calendar/CampaignToday";
import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import FormErrorSummary from "@/app/features/records/forms/FormErrorSummary";
import TodayConditions from "./TodayConditions";
import TodaySetDate from "./TodaySetDate";
import TodayStepper from "./TodayStepper";
import TodaySummary from "./TodaySummary";
import { useCampaignToday } from "./useCampaignToday";

export interface TodayPanelProps {
  campaignId: number;
  today: CampaignToday;
  systems: readonly DateSystem[];
  /** The system the viewer reads dates in. */
  displaySystem: DateSystem;
  /** The world's reference new moon; `null` = no phases shown. */
  moonReferenceDay: number | null;
}

/**
 * The campaign's current day, inside its modal (SPEC-036): the date first
 * and largest, then the hour and its light; moving an hour or a day either
 * way; the moon, the season and the zodiac sign of the day; PF2's
 * temperature and environment; and a weather description generated from
 * all of it, which the DM can re-roll. Every change is saved at once
 * (`updateCampaignToday`) and shown before the save returns.
 */
export default function TodayPanel({
  campaignId,
  today: saved,
  systems,
  displaySystem,
  moonReferenceDay,
}: TodayPanelProps) {
  const t = useTranslations("calendar.today");
  const { today, errors, isSaving, save, moveHours, moveDays } =
    useCampaignToday(campaignId, saved);
  const { currentDay, currentHour } = today;
  return (
    <div className="w-full space-y-5 sm:w-136" data-testid="today-panel">
      <FormErrorSummary errors={errors} meta={campaignCalendarMeta} />
      {currentDay === null ? (
        <p className="text-center text-ink-muted" data-testid="today-unset">
          {t("unset")}
        </p>
      ) : (
        <>
          <TodaySummary
            currentDay={currentDay}
            currentHour={currentHour}
            isUnderground={today.environment === "underground"}
            displaySystem={displaySystem}
            moonReferenceDay={moonReferenceDay}
          />
          <TodayStepper
            currentDay={currentDay}
            currentHour={currentHour}
            isSaving={isSaving}
            onMoveDays={moveDays}
            onMoveHours={moveHours}
            onHourChange={(hour) => void save({ currentHour: hour })}
          />
        </>
      )}
      <TodayConditions
        campaignId={campaignId}
        today={today}
        isSaving={isSaving}
        onSave={(patch) => void save(patch)}
      />
      <TodaySetDate
        systems={systems}
        displaySystem={displaySystem}
        initialValue={{
          universalDay: saved.currentDay,
          hour: saved.currentHour,
        }}
        isOpen={currentDay === null}
        isPending={isSaving}
        onSet={({ universalDay, hour }) =>
          void save({ currentDay: universalDay, currentHour: hour })
        }
      />
    </div>
  );
}
