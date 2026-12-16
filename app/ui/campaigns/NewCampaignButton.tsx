"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import Modal from "@/app/ui/components/Modal";
import BaseButton from "@/app/ui/buttons/BaseButton";
import CampaignForm from "./CampaignForm";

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
      <BaseButton onClick={() => setIsOpen(true)}>{t("create")}</BaseButton>
      <Modal isOpen={isOpen} setIsOpen={setIsOpen} title={t("create")}>
        <div className="w-full sm:w-[32rem]">
          <CampaignForm
            onCancel={() => setIsOpen(false)}
            onSaved={() => setIsOpen(false)}
          />
        </div>
      </Modal>
    </>
  );
}
