"use client";

import { useTransition } from "react";
import HeaderSelect from "./HeaderSelect";
import type { SelectTone } from "./selectTone";
import { useTranslations } from "next-intl";

import type { ViewerCampaign } from "@/app/lib/auth/Viewer";
import selectCampaign from "@/app/lib/auth/selectCampaign";
import { notifyError } from "@/app/lib/notifications/notify";
import { dashboardPath } from "@/i18n/dashboardPath";
import { useRouter } from "@/i18n/navigation";

/**
 * A player's choice of the campaign they are viewing (SPEC-022 §9), in the
 * place the DM's system switch takes. Shown only with two campaigns or more.
 * The choice is a cookie the server checks on every read; picking one opens
 * that campaign's map, under its system, since a place deep-linked in one
 * campaign may be hidden in the other.
 */
export default function CampaignSelector({
  campaigns,
  currentId,
  tone = "panel",
  isNative = false,
}: {
  campaigns: ViewerCampaign[];
  currentId: number | null;
  tone?: SelectTone;
  /** The phone drawer's native control (`HeaderSelect`). */
  isNative?: boolean;
}) {
  const t = useTranslations("common.nav");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <div className="w-full">
      <HeaderSelect
        label={t("campaignSelector")}
        value={currentId === null ? "" : String(currentId)}
        disabled={isPending}
        tone={tone}
        isNative={isNative}
        options={campaigns.map((campaign) => ({
          value: String(campaign.id),
          label: campaign.title,
        }))}
        onChange={(value) => {
          const campaignId = Number(value);
          startTransition(async () => {
            const result = await selectCampaign({ campaignId });
            if (result.ok) {
              router.push(dashboardPath(result.system, "/geography"));
              return;
            }
            // Taken out of that campaign since the page rendered: the
            // refresh drops it from the list.
            notifyError(t("campaignUnavailable"));
            router.refresh();
          });
        }}
      />
    </div>
  );
}
