"use client";

import { useTranslations } from "next-intl";
import { useTransition } from "react";

import { Button } from "@/app/components/buttons/Button";
import endCampaignPreview from "@/app/lib/auth/endCampaignPreview";
import { notifyError } from "@/app/lib/notifications/notify";
import { useRouter } from "@/i18n/navigation";

/**
 * Leaves the DM's preview of a campaign (SPEC-045). With `returnTo` it opens
 * that page; without it the page stays the same and reloads as the DM's own,
 * which is how the 403 page gives way to the page that was asked for.
 */
export default function ExitPreviewButton({ returnTo }: { returnTo?: string }) {
  const t = useTranslations("common.preview");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function exit() {
    startTransition(async () => {
      try {
        await endCampaignPreview();
      } catch (error) {
        console.error("Leaving the preview failed:", error);
        notifyError(t("exitFailed"));
        return;
      }
      if (returnTo === undefined) router.refresh();
      else router.push(returnTo);
    });
  }

  return (
    <Button variant="secondary" onClick={exit} isPending={isPending}>
      {t("exit")}
    </Button>
  );
}
