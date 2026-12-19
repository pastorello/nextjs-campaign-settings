"use client";

import { FormActions } from "@/app/components/forms/FormActions";
import { useState } from "react";
import { useTranslations } from "next-intl";

import { Dialog } from "@/app/components/overlays/Dialog";
import FormErrorSummary from "@/app/features/records/forms/FormErrorSummary";
import Select from "@/app/features/records/forms/inputs/Select";
import type AssignLocationInput from "@/app/lib/definitions/interfaces/maps/AssignLocationInput";
import type MutationResult from "@/app/lib/definitions/types/MutationResult";
import CreatePlaceForm from "@/app/features/geography/CreatePlaceForm";
import { useLocationChoice } from "./hooks/useLocationChoice";
import { NO_PLACE, toPlaceId, toPlaceOptions } from "./locationOptions";

interface AssignLocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  entityId: number;
  currentZoneId: number | null;
  currentPoiId: number | null;
  currentLocationLabel: string;
  assignAction: (input: AssignLocationInput) => Promise<MutationResult>;
  onAssigned?: () => void;
}

type AssignLocationModalBodyProps = Omit<AssignLocationModalProps, "isOpen">;

/**
 * The picker itself, mounted only while the modal is open (see the default
 * export below) — mounting fresh on every open is how the entity's current
 * assignment and a stale Zone/POI list get reset, with no effect-driven
 * `setState` needed for it.
 */
function AssignLocationModalBody({
  onClose,
  entityId,
  currentZoneId,
  currentPoiId,
  currentLocationLabel,
  assignAction,
  onAssigned,
}: AssignLocationModalBodyProps) {
  const t = useTranslations("common.locationModal");
  const tForm = useTranslations("common.form");

  const choice = useLocationChoice(currentZoneId, currentPoiId);
  const { zones, zoneId, poiId, errors, setErrors } = choice;
  const [isSaving, setIsSaving] = useState(false);
  // SPEC-026 — the place the DM meant may not exist yet.
  const [isCreatingPlace, setIsCreatingPlace] = useState(false);

  const handleSubmit = async () => {
    setIsSaving(true);
    const result = await assignAction({ id: entityId, zoneId, poiId });
    setIsSaving(false);

    if (!result.ok) {
      setErrors(result.errors);
      return;
    }

    setErrors({});
    onAssigned?.();
    onClose();
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-muted">
        {t("currentLabel", { location: currentLocationLabel })}
      </p>
      <FormErrorSummary errors={errors} />
      <Select
        label={t("zoneLabel")}
        value={zoneId ?? NO_PLACE}
        onChange={(value) => choice.chooseZone(toPlaceId(value))}
        options={toPlaceOptions(zones, t("zoneNoneOption"))}
      />
      {zoneId !== null && (
        <Select
          label={t("poiLabel")}
          value={poiId ?? NO_PLACE}
          onChange={(value) => choice.choosePoi(toPlaceId(value))}
          options={toPlaceOptions(choice.landmarks, t("poiNoneOption"))}
        />
      )}
      {/* SPEC-026: inline, not a second modal, so the selection stays in view. */}
      {isCreatingPlace ? (
        <CreatePlaceForm
          zones={zones}
          defaultParentId={zoneId}
          onCreated={(place) => {
            setIsCreatingPlace(false);
            choice.chooseCreated(place);
          }}
          onCancel={() => setIsCreatingPlace(false)}
        />
      ) : (
        <button
          type="button"
          onClick={() => setIsCreatingPlace(true)}
          className="text-sm text-accent underline"
        >
          {t("createPlace")}
        </button>
      )}
      {!isCreatingPlace && (
        <FormActions
          submitLabel={isSaving ? tForm("saving") : tForm("save")}
          cancelLabel={tForm("cancel")}
          onCancel={onClose}
          onSubmit={() => void handleSubmit()}
          isPending={isSaving}
        />
      )}
    </div>
  );
}

/**
 * The two-step location picker (SPEC-008 §5/T4): a required Zone, then an
 * optional landmark POI scoped to it. New surface with no precedent to
 * extend — `MapPOIPanel.tsx` creates places, this attaches an existing
 * entity to one that already exists.
 *
 * Shared between NPC and deity admin lists (and, per T5, the map itself):
 * the caller supplies which `assignLocation` mutation to call rather than
 * this component knowing about either domain.
 */
export default function AssignLocationModal({
  isOpen,
  ...bodyProps
}: AssignLocationModalProps) {
  const t = useTranslations("common.locationModal");

  return isOpen ? (
    <Dialog title={t("title")} size="sm" onClose={bodyProps.onClose}>
      <AssignLocationModalBody {...bodyProps} />
    </Dialog>
  ) : null;
}
