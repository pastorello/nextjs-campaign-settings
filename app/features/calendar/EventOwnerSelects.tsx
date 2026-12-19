"use client";

import { useTranslations } from "next-intl";

import campaignEventOwnerMeta from "@/app/lib/config/calendarEvent/campaignEventOwnerMeta";
import CampaignEventOwnerField from "@/app/lib/definitions/enums/calendar/CampaignEventOwnerField";
import Select from "@/app/features/records/forms/inputs/Select";
import type { CampaignEventOwnerOptions } from "./CampaignEventForm";

/**
 * "None": never a row id, which is always positive, and the value
 * `sortSelectOptions` keeps at the top of the list.
 */
export const NO_OWNER = -1;

/**
 * The adventure and the scene a campaign event names. The scene select
 * offers the chosen adventure's scenes, or every scene of the campaign with
 * no adventure chosen — labelled with their adventure — since the action
 * then sets the adventure from the scene. Choosing another adventure drops
 * a scene that is not in it.
 */
export default function EventOwnerSelects({
  ownerOptions,
  adventureId,
  sceneId,
  onChange,
}: {
  ownerOptions: CampaignEventOwnerOptions;
  adventureId: number;
  sceneId: number;
  onChange: (owner: { adventureId: number; sceneId: number }) => void;
}) {
  const t = useTranslations();
  const label = (field: CampaignEventOwnerField) =>
    t(campaignEventOwnerMeta[field].labelKey);
  const adventureTitle = new Map(
    ownerOptions.adventures.map(({ id, name }) => [id, name])
  );
  const scenes = ownerOptions.scenes.filter(
    (scene) => adventureId === NO_OWNER || scene.adventureId === adventureId
  );
  function chooseAdventure(id: number) {
    const scene = ownerOptions.scenes.find(({ id: s }) => s === sceneId);
    const keepsScene = id === NO_OWNER || scene?.adventureId === id;
    onChange({ adventureId: id, sceneId: keepsScene ? sceneId : NO_OWNER });
  }
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <Select
        label={label(CampaignEventOwnerField.adventureId)}
        value={adventureId}
        options={[
          { value: NO_OWNER, label: t("calendar.event.form.noAdventure") },
          ...ownerOptions.adventures.map(({ id, name }) => ({
            value: id,
            label: name,
          })),
        ]}
        onChange={(value) => chooseAdventure(Number(value))}
      />
      <Select
        label={label(CampaignEventOwnerField.sceneId)}
        value={sceneId}
        options={[
          { value: NO_OWNER, label: t("calendar.event.form.noScene") },
          ...scenes.map((scene) => ({
            value: scene.id,
            label:
              adventureId === NO_OWNER
                ? `${adventureTitle.get(scene.adventureId) ?? ""} · ${scene.title}`
                : scene.title,
          })),
        ]}
        onChange={(value) => onChange({ adventureId, sceneId: Number(value) })}
      />
    </div>
  );
}
