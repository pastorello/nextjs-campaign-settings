"use server";

import { cookies } from "next/headers";
import z from "zod";

import type GameSystem from "@/app/lib/definitions/GameSystem";

import previewCampaign from "./previewCampaign";
import { PREVIEW_COOKIE } from "./previewCookie";
import requireDm from "./requireDm";

const startCampaignPreviewSchema = z.object({
  campaignId: z.number().int().positive(),
});

/**
 * The DM starts viewing the app as a campaign's players do (SPEC-045). It
 * writes only a cookie of this browser, without `maxAge`, so the preview
 * ends with the browser session. Returns the campaign's system, for the
 * caller to navigate to, or `ok: false` for a campaign that cannot be
 * previewed.
 */
export default async function startCampaignPreview(
  input: z.input<typeof startCampaignPreviewSchema>
): Promise<{ ok: true; system: GameSystem } | { ok: false }> {
  await requireDm();

  const parsed = startCampaignPreviewSchema.safeParse(input);
  if (!parsed.success) return { ok: false };

  const value = String(parsed.data.campaignId);
  const campaign = await previewCampaign(value);
  if (!campaign) return { ok: false };

  (await cookies()).set(PREVIEW_COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  return { ok: true, system: campaign.system };
}
