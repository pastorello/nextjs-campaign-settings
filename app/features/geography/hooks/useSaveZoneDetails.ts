"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import updateZoneDetails from "@/app/lib/data/maps/updateZoneDetails";
import type FieldErrors from "@/app/lib/definitions/types/FieldErrors";
import { notifyError, notifySuccess } from "@/app/lib/notifications/notify";
import { zoneDetailsInput, type ZoneDraft } from "../zoneDraft";

/**
 * The place edit panel's one write. `save` resolves to whether it
 * committed, so the area buttons can keep the panel open over a failure.
 */
export function useSaveZoneDetails(
  placeId: number,
  storedImageId: number | null,
  onSaved: (title: string, description: string | null) => void
) {
  const t = useTranslations("geography.zoneEdit");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isSaving, setIsSaving] = useState(false);

  const save = async (draft: ZoneDraft): Promise<boolean> => {
    const input = zoneDetailsInput(placeId, draft, storedImageId);
    setIsSaving(true);
    try {
      const result = await updateZoneDetails(input);
      if (!result.ok) {
        setErrors(result.errors);
        return false;
      }
      setErrors({});
      notifySuccess(t("success"));
      onSaved(input.title, input.description);
      return true;
    } catch (error) {
      console.error("Failed to save the place's details:", error);
      notifyError(t("errors.saveFailed"));
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  return { errors, isSaving, save };
}
