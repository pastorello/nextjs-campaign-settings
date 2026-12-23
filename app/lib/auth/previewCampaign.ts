import "server-only";

import z from "zod";

import prisma from "@/app/lib/connections/prisma";
import { activeCampaigns } from "@/app/lib/data/campaigns/activeCampaigns";
import { isGameSystem } from "@/app/lib/definitions/GameSystem";
import toDatabaseError from "@/app/lib/errors/toDatabaseError";

import type { ViewerCampaign } from "./Viewer";

// Postgres's `integer`. A larger id is malformed, not a failed query.
const MAX_ID = 2_147_483_647;

const previewValueSchema = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .pipe(z.number().int().max(MAX_ID));

/**
 * The campaign a preview cookie names (SPEC-045), or null when the value is
 * missing or malformed, or its campaign is archived or gone: no preview is
 * on. `getViewer` and the proxy both ask this, so they agree on whether one
 * is. The caller checks first that the account is a DM's.
 *
 * It throws when the database cannot be read. Answering null there would
 * show the DM their own view while they believe it is the players'.
 */
export default async function previewCampaign(
  value: string | undefined
): Promise<ViewerCampaign | null> {
  const parsed = previewValueSchema.safeParse(value);
  if (!parsed.success) return null;

  let campaign;
  try {
    campaign = await prisma.campaign.findFirst({
      where: { id: parsed.data, ...activeCampaigns },
      select: { id: true, title: true, system: true },
    });
  } catch (error) {
    throw toDatabaseError("reading the previewed campaign", error);
  }
  if (!campaign || !isGameSystem(campaign.system)) return null;
  return { id: campaign.id, title: campaign.title, system: campaign.system };
}
