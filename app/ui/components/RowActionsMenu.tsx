"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Menu,
  MenuButton,
  MenuItem,
  MenuItems,
  MenuSeparator,
} from "@headlessui/react";
import { EllipsisHorizontalIcon } from "@heroicons/react/24/outline";

import PageType from "@/app/lib/definitions/types/PageType";
import assignNpcLocation from "@/app/lib/data/npc/assignLocation";
import assignDeityLocation from "@/app/lib/data/deities/assignLocation";
import type DerivedPlacement from "@/app/lib/definitions/interfaces/maps/DerivedPlacement";
import { useReadOnlyView } from "@/app/ui/dashboard/ReadOnlyView";
import AssignLocationModal from "./AssignLocationModal";
import DeleteRecordDialog from "./DeleteRecordDialog";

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

const ITEM =
  "block w-full rounded-md px-3 py-2.5 text-left text-base text-ink data-focus:bg-surface-alt";

/**
 * An admin row's secondary actions behind one "⋯" button (SPEC-037 §5.6),
 * so a row shows "Modifica" and this, not four icon buttons. "Elimina…"
 * sits last, after a rule, in `danger`. The menu only opens the dialogs;
 * they live outside it so closing the menu does not unmount them.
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
      <Menu>
        <MenuButton
          aria-label={t("moreActions", { name })}
          className="grid h-9 w-10 place-items-center rounded-md border border-rule-strong bg-surface-raised text-ink hover:bg-surface-alt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-open:bg-surface-alt"
        >
          <EllipsisHorizontalIcon aria-hidden="true" className="size-5" />
        </MenuButton>
        <MenuItems
          anchor="bottom end"
          className="z-[1100] w-56 rounded-lg border border-rule-strong bg-surface-raised p-1.5 shadow-lg [--anchor-gap:4px] focus:outline-none"
        >
          {canPlace && (
            <MenuItem>
              <button
                type="button"
                className={ITEM}
                onClick={() => setIsAssigning(true)}
              >
                {t("placeOnMap")}
              </button>
            </MenuItem>
          )}
          <MenuItem>
            {/* A plain `<a download>`, like `BaseButton`'s: `next/link`
                would prefetch the file and route to it. */}
            <a href={exportHref} download className={ITEM}>
              {t("exportMarkdown")}
            </a>
          </MenuItem>
          <MenuSeparator className="my-1.5 h-px bg-rule" />
          <MenuItem>
            <button
              type="button"
              className={`${ITEM} font-semibold text-danger`}
              onClick={() => setIsDeleting(true)}
            >
              {t("deleteEllipsis")}
            </button>
          </MenuItem>
        </MenuItems>
      </Menu>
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
