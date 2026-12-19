"use client";

import ZoneEditPanel from "@/app/features/geography/ZoneEditPanel";
import OutlineEditBar from "@/app/features/geography/OutlineEditBar";
import type {
  EditingArea,
  EditingOutline,
} from "@/app/features/geography/hooks/useAreaDrawing";
import type { NavigableChild } from "@/app/modules/maps/hooks/useNavigableChildren";

/**
 * "Modifica" for a child place (TD-104), mounted per child so its form seeds
 * from the right one, and the outline editor's bar — its way out and its way
 * to commit (SPEC-024 T5).
 */
export default function WorldMapZoneEditor({
  editingZone,
  editingOutline,
  onCloseZone,
  onZoneEdited,
  armAreaRedraw,
  armOutlineEdit,
  saveOutline,
  cancelOutline,
}: {
  editingZone: NavigableChild | null;
  editingOutline: EditingOutline | null;
  onCloseZone: () => void;
  onZoneEdited: () => void;
  armAreaRedraw: (area: EditingArea) => void;
  armOutlineEdit: (area: EditingOutline) => void;
  saveOutline: () => void;
  cancelOutline: () => void;
}) {
  return (
    <>
      {editingZone && (
        <ZoneEditPanel
          placeId={editingZone.id}
          isOpen
          onClose={onCloseZone}
          title={editingZone.title}
          description={editingZone.description}
          imageId={editingZone.imageId}
          searchAliases={editingZone.searchAliases}
          hasFootprint={editingZone.footprint !== null}
          onSaved={onZoneEdited}
          onRedrawArea={(title) => armAreaRedraw({ id: editingZone.id, title })}
          onEditOutline={(title) => {
            if (!editingZone.footprint) return;
            armOutlineEdit({
              id: editingZone.id,
              title,
              footprint: editingZone.footprint,
              centre: [editingZone.lat, editingZone.lng],
            });
          }}
        />
      )}
      {editingOutline && (
        <OutlineEditBar
          title={editingOutline.title}
          onSave={saveOutline}
          onCancel={cancelOutline}
        />
      )}
    </>
  );
}
