"use server";

import { cookies } from "next/headers";

import { auth } from "@/auth";

import { PREVIEW_COOKIE } from "./previewCookie";
import { UnauthorizedError } from "./requireDm";

/**
 * Leaves the preview (SPEC-045). It checks the session, not the role:
 * clearing one's own browser's cookie grants nothing beyond what the account
 * may already do, and a DM demoted during a preview can still clear it.
 */
export default async function endCampaignPreview(): Promise<void> {
  const session = await auth();
  if (!session?.user) throw new UnauthorizedError();

  (await cookies()).delete(PREVIEW_COOKIE);
}
