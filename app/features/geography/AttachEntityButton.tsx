"use client";

import { useState } from "react";

import AssignLocationModal from "@/app/features/geography/AssignLocationModal";
import type { LinkableEntityOption } from "@/app/lib/data/maps/fetchLinkableEntities";
import type { LinkableEntityType } from "@/app/modules/maps/types/poi";
import { ASSIGN_LOCATION_ACTIONS } from "./assignLocationActions";
import EntityPickerDialog from "./EntityPickerDialog";

interface AttachEntityButtonProps {
  /** The zone currently being viewed — pre-fills the modal's Zone step. */
  zoneId: number;
  /**
   * Pre-fills the landmark step from a landmark popover (SPEC-016 T7); then
   * `zoneId` is the landmark's enclosing zone.
   */
  poiId?: number | null | undefined;
  /** Opened from `PlacePopover`'s "Collega personaggio" (SPEC-016 T4). */
  isOpen: boolean;
  onClose: () => void;
  onAttached?: (() => void) | undefined;
}

/**
 * The map's own entry point into the assignment modal (SPEC-008 §5/T5) —
 * "pick an existing NPC/deity and attach it to the zone or landmark
 * currently in view." Unlike the admin list's per-row button, there is no
 * single entity in context yet, so this adds a first step (type, then
 * entity) before handing off to the same modal and the same mutation the
 * admin list uses.
 */
export default function AttachEntityButton({
  zoneId,
  poiId = null,
  isOpen,
  onClose,
  onAttached,
}: AttachEntityButtonProps) {
  const [picked, setPicked] = useState<{
    type: LinkableEntityType;
    entity: LinkableEntityOption;
  } | null>(null);

  const reset = () => {
    setPicked(null);
    onClose();
  };

  if (!isOpen && picked === null) return null;
  if (picked === null) {
    return (
      <EntityPickerDialog
        onPick={(type, entity) => setPicked({ type, entity })}
        onCancel={reset}
      />
    );
  }
  return (
    <AssignLocationModal
      isOpen
      onClose={reset}
      entityId={picked.entity.id}
      currentZoneId={zoneId}
      currentPoiId={poiId}
      currentLocationLabel={picked.entity.name}
      assignAction={ASSIGN_LOCATION_ACTIONS[picked.type]}
      onAssigned={() => {
        onAttached?.();
        reset();
      }}
    />
  );
}
