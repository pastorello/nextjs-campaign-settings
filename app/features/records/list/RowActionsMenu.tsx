"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import PageType from "@/app/lib/definitions/types/PageType";
import assignNpcLocation from "@/app/lib/data/npc/assignLocation";
import assignDeityLocation from "@/app/lib/data/deities/assignLocation";
import type DerivedPlacement from "@/app/lib/definitions/interfaces/maps/DerivedPlacement";
import { useReadOnlyView } from "@/app/features/app-shell/ReadOnlyView";
import ActionsMenu from "@/app/components/overlays/ActionsMenu";
import AssignLocationModal from "@/app/features/geography/AssignLocationModal";
import DeleteRecordDialog from "@/app/features/records/dialogs/DeleteRecordDialog";

interface RowActionsMenuProps {
  pageType: PageType;
  id: number;
  name: string;
  /** The row's own Markdown export (SPEC-033 T1). */
  exportHref: string;
  /**
   * Where an NPC or a deity stands (SPEC-008), which adds "Posiziona sulla
   * mappa"; `undefined` for a domain that has no place.
   */
  placement?:
    { current: DerivedPlacement | undefined; unknownLabel: string } | undefined;
}

/**
 * An admin row's secondary actions behind one "⋯" button (SPEC-037 §5.6),
 * so a row shows "Modifica" and this, not four icon buttons. "Elimina…"
 * sits last, after a rule, in `danger` (`ActionsMenu`). The menu only opens
 * the dialogs; they live outside it so closing the menu does not unmount
 * them.
 */
export default function RowActionsMenu({
  pageType,
  id,
  name,
  exportHref,
  placement,
}: RowActionsMenuProps) {
  const t = useTranslations("common.table");
  const router = useRouter();
  // SPEC-022 T8b: a player reads the location; assigning it is the DM's.
  const readOnly = useReadOnlyView();
  const [isAssigning, setIsAssigning] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const assignAction =
    pageType === PageType.Npc
      ? assignNpcLocation
      : pageType === PageType.Deity
        ? assignDeityLocation
        : null;
  const canPlace = placement && assignAction && !readOnly;

  return (
    <>
      <ActionsMenu
        label={t("moreActions", { name })}
        items={[
          ...(canPlace
            ? [
                {
                  key: "place",
                  label: t("placeOnMap"),
                  onSelect: () => setIsAssigning(true),
                },
              ]
            : []),
          {
            key: "export",
            label: t("exportMarkdown"),
            href: exportHref,
            isDownload: true,
          },
          {
            key: "delete",
            label: t("deleteEllipsis"),
            onSelect: () => setIsDeleting(true),
            isDanger: true,
          },
        ]}
      />
      {canPlace && (
        <AssignLocationModal
          isOpen={isAssigning}
          onClose={() => setIsAssigning(false)}
          entityId={id}
          currentZoneId={placement.current?.zoneId ?? null}
          currentPoiId={placement.current?.poiId ?? null}
          currentLocationLabel={
            placement.current?.place ?? placement.unknownLabel
          }
          assignAction={assignAction}
          onAssigned={() => router.refresh()}
        />
      )}
      <DeleteRecordDialog
        pageName={name}
        pageId={id}
        pageType={pageType}
        isOpen={isDeleting}
        setIsOpen={setIsDeleting}
      />
    </>
  );
}
