"use client";

import { FormEvent, useState } from "react";
import { useTranslations } from "next-intl";

import { FormActions } from "@/app/components/forms/FormActions";
import { Dialog } from "@/app/components/overlays/Dialog";
import zoneMeta from "@/app/lib/config/geography/zoneMeta";
import FormErrorSummary from "@/app/features/records/forms/FormErrorSummary";
import { useSaveZoneDetails } from "./hooks/useSaveZoneDetails";
import ZoneAreaControls from "./ZoneAreaControls";
import ZoneDetailsFields from "./ZoneDetailsFields";
import { toZoneDraft } from "./zoneDraft";

interface ZoneEditPanelProps {
  placeId: number;
  /** Opened from `PlacePopover`'s "Modifica" entry. */
  isOpen: boolean;
  onClose: () => void;
  /** The stored values, as the popover last saw them. */
  title: string;
  description: string | null;
  /** The place's picture, a `recordImage` id (SPEC-020 T3). */
  imageId: number | null;
  /** The place's other names, one per line (SPEC-043); `null` for none. */
  searchAliases: string | null;
  /** Whether the place is an area (SPEC-009) rather than a point. */
  hasFootprint: boolean;
  onSaved: (title: string, description: string | null) => void;
  /**
   * Hands the redraw drag back to `WorldMap` (SPEC-009 T5), with the
   * just-saved name for its failure toast.
   */
  onRedrawArea: (title: string) => void;
  /** Hands outline editing back to `WorldMap` (SPEC-024 T5), likewise. */
  onEditOutline: (title: string) => void;
}

type ZoneEditFormProps = Omit<ZoneEditPanelProps, "isOpen">;

/**
 * The panel's fields. The area buttons save first, then close and hand the
 * gesture to the map, where no modal may sit.
 */
function ZoneEditForm({
  placeId,
  onClose,
  title,
  description,
  imageId,
  searchAliases,
  hasFootprint,
  onSaved,
  onRedrawArea,
  onEditOutline,
}: ZoneEditFormProps) {
  const t = useTranslations();
  const [draft, setDraft] = useState(() =>
    toZoneDraft({ title, description, imageId, searchAliases })
  );
  const { errors, isSaving, save } = useSaveZoneDetails(
    placeId,
    imageId,
    onSaved
  );
  async function saveThen(handOff?: (title: string) => void) {
    if (!(await save(draft))) return;
    onClose();
    handOff?.(draft.name.trim());
  }

  return (
    <form
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        void saveThen();
      }}
      className="flex flex-col gap-4"
    >
      <FormErrorSummary errors={errors} meta={zoneMeta} />
      <ZoneDetailsFields
        draft={draft}
        onChange={setDraft}
        storedDescription={description}
      />
      <ZoneAreaControls
        hasFootprint={hasFootprint}
        isSaving={isSaving}
        onEditOutline={() => void saveThen(onEditOutline)}
        onRedraw={() => void saveThen(onRedrawArea)}
      />
      <FormActions
        submitLabel={t("geography.zoneEdit.save")}
        cancelLabel={t("common.form.cancel")}
        onCancel={onClose}
        isPending={isSaving}
      />
    </form>
  );
}

/**
 * A place's edit panel (TD-104): name, other names (SPEC-043), description,
 * picture and area in one surface, decided by the DM on 2026-08-30. A
 * bespoke map control (ADR-0011) that consumes `zoneMeta`'s validators and
 * labels. The form mounts on each open, so it always starts from the
 * stored values.
 */
export default function ZoneEditPanel({
  isOpen,
  ...props
}: ZoneEditPanelProps) {
  const t = useTranslations("geography.zoneEdit");
  if (!isOpen) return null;
  return (
    <Dialog title={t("title")} size="sm" onClose={() => props.onClose()}>
      <ZoneEditForm {...props} />
    </Dialog>
  );
}
