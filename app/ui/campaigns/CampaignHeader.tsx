"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import campaignMeta from "@/app/lib/config/campaigns/campaignMeta";
import CampaignMetaField from "@/app/lib/definitions/enums/campaign/CampaignMetaField";
import Campaign from "@/app/lib/definitions/interfaces/campaign/Campaign";
import PageHeader from "@/app/components/typography/PageHeader";

import CampaignForm from "./CampaignForm";
import renderRichText from "@/app/lib/utils/data/renderRichText";
import { Button } from "@/app/components/buttons/Button";

interface CampaignHeaderProps {
  campaign: Campaign;
}

/**
 * The campaign's own fields (title, synopsis, party size), read-only until
 * the DM asks to edit them — `updateCampaign` (T6) has no other caller in
 * the app. Outside the metadata layer (ADR-0011), same as `CampaignForm`.
 */
export default function CampaignHeader({ campaign }: CampaignHeaderProps) {
  const t = useTranslations();
  const [isEditing, setIsEditing] = useState(false);

  if (isEditing) {
    return (
      <CampaignForm
        campaign={campaign}
        onCancel={() => setIsEditing(false)}
        onSaved={() => setIsEditing(false)}
      />
    );
  }

  return (
    <div>
      <PageHeader
        className="mb-2"
        actions={
          <Button onClick={() => setIsEditing(true)} variant="secondary">
            {t("common.table.edit")}
          </Button>
        }
      >
        {campaign.title}
      </PageHeader>
      {campaign.synopsis && (
        <div className="mb-2 text-ink-muted">
          {renderRichText(campaign.synopsis)}
        </div>
      )}
      <p className="mb-4 text-sm text-ink-muted">
        {t(campaignMeta[CampaignMetaField.partySize].labelKey ?? "")}:{" "}
        {campaign.partySize}
      </p>
    </div>
  );
}
