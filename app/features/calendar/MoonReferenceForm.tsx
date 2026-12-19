"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import useMutationSubmit from "@/app/lib/hooks/useMutationSubmit";
import calendarSettingsMeta from "@/app/lib/config/calendar/calendarSettingsMeta";
import setMoonReferenceDay from "@/app/lib/data/calendar/setMoonReferenceDay";
import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import FormErrorSummary from "@/app/features/records/forms/FormErrorSummary";
import WorldDayDialog from "./WorldDayDialog";
import { Button } from "@/app/components/buttons/Button";

interface MoonReferenceFormProps {
  systems: readonly DateSystem[];
  /** The saved reference new moon, a universal day; `null` when unset. */
  moonNewMoonDay: number | null;
  /** The system the viewer reads dates in — the input opens in it. */
  displaySystemId: number;
}

/**
 * The moon's reference new moon (SPEC-014 §5.3): one universal day, entered
 * through `WorldDateInput` like every other date, from which every phase is
 * counted. "Clear" sets it back to `null` — no phase shown anywhere. The
 * input's hour is ignored: a phase belongs to a whole day.
 *
 * The page shows the saved reference as read-only text; the input opens in
 * a dialog from "Imposta data" (SPEC-038 T4).
 */
export default function MoonReferenceForm({
  systems,
  moonNewMoonDay,
  displaySystemId,
}: MoonReferenceFormProps) {
  const t = useTranslations();
  const router = useRouter();
  const { errors, isSaving, submit } = useMutationSubmit();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  async function save(day: number | null) {
    const saved = await submit(() =>
      setMoonReferenceDay({ moonNewMoonDay: day })
    );
    if (!saved) return;
    setIsDialogOpen(false);
    router.refresh();
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => setIsDialogOpen(true)}
          variant="secondary"
          disabled={isSaving}
        >
          {t("calendar.setDateButton")}
        </Button>
        {moonNewMoonDay !== null && (
          <Button
            onClick={() => void save(null)}
            variant="secondary"
            disabled={isSaving}
          >
            {t("calendar.moon.clearButton")}
          </Button>
        )}
      </div>
      {isDialogOpen && (
        <WorldDayDialog
          title={t("calendar.moon.title")}
          legend={t(calendarSettingsMeta.moonNewMoonDay.labelKey)}
          testId="moon-reference-dialog"
          systems={systems}
          initialDay={moonNewMoonDay}
          initialSystemId={displaySystemId}
          errorSummary={
            <FormErrorSummary errors={errors} meta={calendarSettingsMeta} />
          }
          isPending={isSaving}
          onCancel={() => setIsDialogOpen(false)}
          onSave={(day) => void save(day)}
        />
      )}
    </>
  );
}
