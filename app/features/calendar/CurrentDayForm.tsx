"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import useMutationSubmit from "@/app/lib/hooks/useMutationSubmit";
import campaignCalendarMeta from "@/app/lib/config/calendar/campaignCalendarMeta";
import setCampaignCurrentDay from "@/app/lib/data/calendar/setCampaignCurrentDay";
import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import FormErrorSummary from "@/app/features/records/forms/FormErrorSummary";
import WorldDate from "./WorldDate";
import WorldDayDialog from "./WorldDayDialog";
import { Button } from "@/app/components/buttons/Button";

interface CurrentDayFormProps {
  campaignId: number;
  systems: readonly DateSystem[];
  /** The saved current day, a universal day; `null` when unset. */
  currentDay: number | null;
  /** The system the viewer reads dates in — shown in, and the input opens in. */
  displaySystem: DateSystem;
}

/**
 * The campaign's "today" (SPEC-014 §5.5, T6): shown in the displayed
 * system, set through `WorldDateInput` like every other date, advanced one
 * day at a time — the DM moves it by hand as play goes on — or cleared,
 * after which nothing reads as past. The input's hour is ignored: today is
 * a whole day.
 *
 * The page shows a read-only box; the input opens in a dialog from
 * "Imposta data" (SPEC-038 T4), since it is set far less often than the
 * calendar under it is read.
 */
export default function CurrentDayForm({
  campaignId,
  systems,
  currentDay,
  displaySystem,
}: CurrentDayFormProps) {
  const t = useTranslations();
  const router = useRouter();
  const { errors, isSaving, submit } = useMutationSubmit();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  async function save(day: number | null) {
    const saved = await submit(() =>
      setCampaignCurrentDay(campaignId, { currentDay: day })
    );
    if (!saved) return;
    setIsDialogOpen(false);
    router.refresh();
  }

  return (
    <section
      className="mt-4 rounded-md border border-rule bg-surface-raised p-3"
      data-testid="current-day"
    >
      <CurrentDayValue currentDay={currentDay} system={displaySystem} />
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => setIsDialogOpen(true)}
          variant="secondary"
          disabled={isSaving}
        >
          {t("calendar.setDateButton")}
        </Button>
        {currentDay !== null && (
          <>
            <Button
              onClick={() => void save(currentDay + 1)}
              variant="secondary"
              disabled={isSaving}
            >
              {t("calendar.campaign.today.advanceButton")}
            </Button>
            <Button
              onClick={() => void save(null)}
              variant="secondary"
              disabled={isSaving}
            >
              {t("calendar.campaign.today.clearButton")}
            </Button>
          </>
        )}
      </div>
      {isDialogOpen && (
        <WorldDayDialog
          title={t("calendar.campaign.today.label")}
          legend={t(campaignCalendarMeta.currentDay.labelKey)}
          testId="current-day-dialog"
          systems={systems}
          initialDay={currentDay}
          initialSystemId={displaySystem.id}
          errorSummary={
            <FormErrorSummary errors={errors} meta={campaignCalendarMeta} />
          }
          isPending={isSaving}
          onCancel={() => setIsDialogOpen(false)}
          onSave={(day) => void save(day)}
        />
      )}
    </section>
  );
}

function CurrentDayValue({
  currentDay,
  system,
}: {
  currentDay: number | null;
  system: DateSystem;
}) {
  const t = useTranslations();
  return (
    <p className="mb-2 text-sm" data-testid="current-day-value">
      {currentDay === null ? (
        t("calendar.campaign.today.unset")
      ) : (
        <>
          <span className="font-medium">
            {t(campaignCalendarMeta.currentDay.labelKey)}:
          </span>{" "}
          <WorldDate universalDay={currentDay} system={system} />
        </>
      )}
    </p>
  );
}
