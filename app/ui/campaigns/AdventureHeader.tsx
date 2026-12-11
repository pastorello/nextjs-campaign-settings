"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { dashboardPath } from "@/i18n/dashboardPath";
import useGameSystem from "@/app/lib/hooks/useGameSystem";
import adventureMeta from "@/app/lib/config/campaigns/adventureMeta";
import AdventureMetaField from "@/app/lib/definitions/enums/campaign/AdventureMetaField";
import Adventure from "@/app/lib/definitions/interfaces/campaign/Adventure";
import { CurrencyUnit } from "@/app/lib/utils/currency/convertCurrency";
import PageHeader from "@/app/ui/typography/PageHeader";
import BaseButton from "@/app/ui/buttons/BaseButton";
import ButtonSize from "@/app/ui/buttons/BaseButton/ButtonSize";
import ButtonVariant from "@/app/ui/buttons/BaseButton/ButtonVariant";

import AdventureInfoForm from "./AdventureInfoForm";
import renderRichText from "@/app/lib/utils/data/renderRichText";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import tierOfLevel from "@/app/lib/utils/daggerheart/tierOfLevel";

interface AdventureHeaderProps {
  adventure: Adventure;
  /** The rules it is planned under (SPEC-030): Daggerheart shows a tier. */
  rulesSystem?: GameSystem;
}

/**
 * The adventure's own fields (title, target level, synopsis, budget
 * targets), read-only until the DM asks to edit them (SPEC-013 §5.3, T8) —
 * same "read-only until asked" shape `CampaignHeader` uses. `position`/
 * `status` are deliberately absent — `AdventureLadder` owns those. The
 * budget panel (target vs. assigned vs. found) is T9's, not this header's.
 * The free-text `timeline` field this used to show, with a note to move it
 * into calendar events, was dropped in SPEC-014 T8 — see that spec's §10.
 */
export default function AdventureHeader({
  adventure,
  rulesSystem = "dnd5e",
}: AdventureHeaderProps) {
  const t = useTranslations();
  const system = useGameSystem();
  const [isEditing, setIsEditing] = useState(false);

  if (isEditing) {
    return (
      <AdventureInfoForm
        adventure={adventure}
        rulesSystem={rulesSystem}
        onCancel={() => setIsEditing(false)}
        onSaved={() => setIsEditing(false)}
      />
    );
  }

  const currencyUnit = (adventure.currencyUnit ?? "silver") as CurrencyUnit;

  return (
    <div>
      <Link
        href={dashboardPath(
          system,
          adventure.campaignId === null
            ? "/campaign"
            : `/campaign/${adventure.campaignId}`
        )}
        className="mb-2 inline-block text-sm text-accent underline"
      >
        {t("adventure.backToCampaign")}
      </Link>
      <PageHeader
        className="mb-2"
        actions={
          <BaseButton
            onClick={() => setIsEditing(true)}
            size={ButtonSize.small}
            variant={ButtonVariant.secondary}
          >
            {t("common.table.edit")}
          </BaseButton>
        }
      >
        {adventure.title}
      </PageHeader>
      <p className="mb-2 text-sm text-ink-muted">
        {t(adventureMeta[AdventureMetaField.targetLevel].labelKey ?? "")}:{" "}
        {adventure.targetLevel}
        {rulesSystem === "daggerheart" &&
          ` · ${t("adventure.tier", { tier: tierOfLevel(adventure.targetLevel) })}`}
      </p>
      {adventure.synopsis && (
        <div className="mb-2 text-ink-muted">
          {renderRichText(adventure.synopsis)}
        </div>
      )}
      {/* 5e's display unit; a Daggerheart adventure counts in handfuls. */}
      {rulesSystem === "dnd5e" && (
        <p className="mb-4 text-sm text-ink-muted">
          {t(adventureMeta[AdventureMetaField.currencyUnit].labelKey ?? "")}:{" "}
          {t(`adventure.currencyUnits.${currencyUnit}`)}
        </p>
      )}
    </div>
  );
}
