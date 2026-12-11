"use server";

import { z } from "zod";

import prisma from "@/app/lib/connections/prisma";
import requireDm from "@/app/lib/auth/requireDm";
import campaignCalendarMeta from "@/app/lib/config/calendar/campaignCalendarMeta";
import toFieldErrors from "@/app/lib/data/validation/toFieldErrors";
import MutationResult from "@/app/lib/definitions/types/MutationResult";
import CampaignTodayPatch from "@/app/lib/definitions/interfaces/calendar/CampaignTodayPatch";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";
import { revalidateDashboard } from "@/app/lib/utils/revalidateDashboard";
import findCampaignId from "./findCampaignId";

const todaySchema = z
  .object({
    currentDay: campaignCalendarMeta.currentDay.validator,
    currentHour: campaignCalendarMeta.currentHour.validator,
    temperature: campaignCalendarMeta.temperature.validator,
    environment: campaignCalendarMeta.environment.validator,
    weatherSeed: campaignCalendarMeta.weatherSeed.validator,
  })
  .partial()
  .strict();

/**
 * Saves any part of a campaign's "now" (SPEC-036 §5.2–5.5): its day and
 * hour, PF2 temperature and environment, and the weather's re-roll count.
 * Only the fields given are written, so moving the hour never resets the
 * environment the DM picked. Each value goes through its `PageMeta`
 * validator; an unknown key is refused rather than ignored.
 */
export default async function updateCampaignToday(
  campaignId: number,
  patch: CampaignTodayPatch
): Promise<MutationResult> {
  await requireDm();

  const parsed = todaySchema.safeParse(patch);
  if (!parsed.success) {
    return { ok: false, errors: toFieldErrors(parsed.error) };
  }

  // Field by field, as `updatePoi` does: under `exactOptionalPropertyTypes`
  // `.partial()`'s `T | undefined` does not match Prisma's update input.
  const { currentDay, currentHour, temperature, environment, weatherSeed } =
    parsed.data;
  const id = await findCampaignId(campaignId);
  try {
    await prisma.campaign.update({
      where: { id },
      data: {
        ...(currentDay !== undefined && { currentDay }),
        ...(currentHour !== undefined && { currentHour }),
        ...(temperature !== undefined && { temperature }),
        ...(environment !== undefined && { environment }),
        ...(weatherSeed !== undefined && { weatherSeed }),
      },
    });
  } catch (error) {
    throw toDatabaseError("saving the campaign's current day", error);
  }

  revalidateDashboard("campaign/[campaignId]");
  return { ok: true };
}
