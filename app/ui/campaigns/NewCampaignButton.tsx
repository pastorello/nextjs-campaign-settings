"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { Dialog } from "@/app/components/overlays/Dialog";
import CampaignForm from "./CampaignForm";
import { Button } from "@/app/components/buttons/Button";

/**
 * "Nuova campagna" (SPEC-038 T4): the campaign list's primary action, in its
 * `PageHeader` or its empty state, opening `CampaignForm` in a dialog. A
 * campaign is created once in a long while, so its form no longer sits open
 * under the cards. Creating one opens its page, as before.
 */
export default function NewCampaignButton() {
  const t = useTranslations("campaign.list");
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setIsOpen(true)}>{t("create")}</Button>
      {isOpen && (
        <Dialog title={t("create")} onClose={() => setIsOpen(false)}>
          <div className="w-full sm:w-lg">
            <CampaignForm
              onCancel={() => setIsOpen(false)}
              onSaved={() => setIsOpen(false)}
            />
          </div>
        </Dialog>
      )}
    </>
  );
}
