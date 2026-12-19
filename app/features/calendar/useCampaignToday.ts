"use client";

import { useState } from "react";

import { useRouter } from "@/i18n/navigation";
import { stepHour } from "@/app/lib/calendar/stepHour";
import updateCampaignToday from "@/app/lib/data/calendar/updateCampaignToday";
import CampaignToday from "@/app/lib/definitions/interfaces/calendar/CampaignToday";
import CampaignTodayPatch from "@/app/lib/definitions/interfaces/calendar/CampaignTodayPatch";
import useMutationSubmit from "@/app/lib/hooks/useMutationSubmit";

/**
 * The campaign's current day as the panel edits it: every change is shown
 * at once and saved (`updateCampaignToday`), and rolled back if refused.
 */
export function useCampaignToday(campaignId: number, saved: CampaignToday) {
  const router = useRouter();
  const { errors, isSaving, submit } = useMutationSubmit();
  const [today, setToday] = useState<CampaignToday>(saved);

  async function save(patch: CampaignTodayPatch) {
    const previous = today;
    setToday({ ...today, ...patch });
    const ok = await submit(() => updateCampaignToday(campaignId, patch));
    if (!ok) {
      setToday(previous);
      return;
    }
    router.refresh();
  }

  function moveHours(delta: number) {
    if (today.currentDay === null) return;
    const next = stepHour(today.currentDay, today.currentHour ?? 0, delta);
    if (next === null) return;
    void save({ currentDay: next.universalDay, currentHour: next.hour });
  }

  function moveDays(delta: number) {
    if (today.currentDay === null) return;
    const day = today.currentDay + delta;
    if (day < 0) return;
    void save({ currentDay: day });
  }

  return { today, errors, isSaving, save, moveHours, moveDays };
}
