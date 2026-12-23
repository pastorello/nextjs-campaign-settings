"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import archiveCampaign from "@/app/lib/data/campaigns/archiveCampaign";
import copyCampaign from "@/app/lib/data/campaigns/copyCampaign";
import restoreCampaign from "@/app/lib/data/campaigns/restoreCampaign";
import { notifyError, notifySuccess } from "@/app/lib/notifications/notify";
import { resolveFirstFieldError } from "@/app/lib/utils/i18n/resolveFieldErrors";
import { dashboardPath } from "@/i18n/dashboardPath";
import { useRouter } from "@/i18n/navigation";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import { Button } from "@/app/components/buttons/Button";

import ViewAsPlayersButton from "./ViewAsPlayersButton";

interface CampaignActionsProps {
  campaignId: number;
  isArchived: boolean;
  system: GameSystem;
}

/**
 * The campaign page's actions: archive (SPEC-032 §5.6) — "Archivia" while the
 * campaign is active, "Riattiva" once it is not; reversible and it deletes
 * nothing, so it asks no confirmation, and the DM stays on the campaign — and
 * "Copia campagna" (§5.5), after which the DM lands on the copy's page. An
 * active campaign also opens as its players see it (SPEC-045); an archived
 * one does not, since they cannot read it either.
 */
export default function CampaignActions({
  campaignId,
  isArchived,
  system,
}: CampaignActionsProps) {
  const t = useTranslations("campaign.archive");
  const tCopy = useTranslations("campaign.copy");
  const tRoot = useTranslations();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    try {
      const result = isArchived
        ? await restoreCampaign({ campaignId })
        : await archiveCampaign({ campaignId });
      if (!result.ok) {
        notifyError(
          resolveFirstFieldError(result.errors, tRoot) ??
            tRoot("accounts.failed")
        );
        return;
      }
      notifySuccess(isArchived ? t("restored") : t("archived"));
      router.refresh();
    } catch (error) {
      console.error("Archiving or restoring a campaign failed:", error);
      notifyError(tRoot("accounts.failed"));
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    setBusy(true);
    try {
      const result = await copyCampaign({ campaignId });
      if (!result.ok) {
        notifyError(
          resolveFirstFieldError(result.errors, tRoot) ??
            tCopy("campaignFailed")
        );
        return;
      }
      notifySuccess(tCopy("campaignCopied"));
      router.push(dashboardPath(system, `/campaign/${result.id}`));
    } catch (error) {
      console.error("Copying a campaign failed:", error);
      notifyError(tCopy("campaignFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {!isArchived && (
        <ViewAsPlayersButton campaignId={campaignId} disabled={busy} />
      )}
      <Button onClick={() => void copy()} variant="secondary" disabled={busy}>
        {tCopy("campaignButton")}
      </Button>
      <Button onClick={() => void toggle()} variant="secondary" disabled={busy}>
        {isArchived ? t("restore") : t("archive")}
      </Button>
    </div>
  );
}
