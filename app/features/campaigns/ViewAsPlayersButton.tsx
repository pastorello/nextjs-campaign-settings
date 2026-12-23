"use client";

import { useTranslations } from "next-intl";
import { unstable_rethrow } from "next/navigation";
import { useTransition } from "react";

import { Button } from "@/app/components/buttons/Button";
import startCampaignPreview from "@/app/lib/auth/startCampaignPreview";
import { notifyError } from "@/app/lib/notifications/notify";
import { useRouter } from "@/i18n/navigation";

/**
 * Starts the DM's preview of a campaign (SPEC-045). The action itself opens
 * the overview, under the campaign's system, as its players see it.
 */
export default function ViewAsPlayersButton({
  campaignId,
  disabled = false,
}: {
  campaignId: number;
  disabled?: boolean;
}) {
  const t = useTranslations("common.preview");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function start() {
    startTransition(async () => {
      try {
        // It returns only when it refuses, for a campaign archived or
        // deleted since the page rendered: the refresh says so.
        await startCampaignPreview({ campaignId });
        router.refresh();
      } catch (error) {
        // A started preview arrives here, as the action's redirect.
        unstable_rethrow(error);
        console.error("Starting the preview failed:", error);
      }
      notifyError(t("startFailed"));
    });
  }

  return (
    <Button
      variant="secondary"
      onClick={start}
      isPending={isPending}
      disabled={disabled}
    >
      {t("start")}
    </Button>
  );
}
