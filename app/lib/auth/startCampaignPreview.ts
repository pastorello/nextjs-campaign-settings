"use server";

import { getLocale } from "next-intl/server";
import { cookies } from "next/headers";
import z from "zod";

import { dashboardPath } from "@/i18n/dashboardPath";
import { redirect } from "@/i18n/navigation";

import previewCampaign from "./previewCampaign";
import { PREVIEW_COOKIE } from "./previewCookie";
import requireDm from "./requireDm";

const startCampaignPreviewSchema = z.object({
  campaignId: z.number().int().positive(),
});

/**
 * The DM starts viewing the app as a campaign's players do (SPEC-045). It
 * writes only a cookie of this browser, without `maxAge`, so the preview
 * ends with the browser session. It then redirects to the overview of the
 * campaign's system, or returns `ok: false` for a campaign that cannot be
 * previewed.
 *
 * The redirect is the server's on purpose. An action that sets a cookie and
 * returns re-renders the page it was posted from, and "back" from the
 * preview would then show that copy of the DM's campaign page.
 */
export default async function startCampaignPreview(
  input: z.input<typeof startCampaignPreviewSchema>
): Promise<{ ok: false }> {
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
  return redirect({
    href: dashboardPath(campaign.system),
    locale: await getLocale(),
  });
}
