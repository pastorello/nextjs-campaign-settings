import { EyeIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import type { ViewerCampaign } from "@/app/lib/auth/Viewer";
import { dashboardPath } from "@/i18n/dashboardPath";

import ExitPreviewButton from "./ExitPreviewButton";

/**
 * Says that the DM is seeing the app as a campaign's players do, and offers
 * the way back to the campaign's page (SPEC-045 §5). Above the header on
 * every dashboard page of the preview, and the only thing there that a
 * player would not have.
 */
export default function PreviewBar({ campaign }: { campaign: ViewerCampaign }) {
  const t = useTranslations("common.preview");

  return (
    <aside
      aria-label={t("barLabel")}
      className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b-4 border-ornament bg-surface-raised px-3 py-2 text-ink md:px-8"
    >
      <p className="flex min-w-0 items-center gap-2 font-semibold">
        <EyeIcon aria-hidden="true" className="size-5 flex-none" />
        <span className="min-w-0 wrap-anywhere">
          {t("viewing", { campaign: campaign.title })}
        </span>
      </p>
      <ExitPreviewButton
        returnTo={dashboardPath(campaign.system, `/campaign/${campaign.id}`)}
      />
    </aside>
  );
}
