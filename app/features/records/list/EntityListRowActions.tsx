import type { ReactNode } from "react";

import listConfig from "@/app/lib/config/listConfig";
import exportHref from "@/app/lib/utils/export/exportHref";
import type ListItem from "@/app/lib/definitions/interfaces/ListItem";
import type DerivedPlacement from "@/app/lib/definitions/interfaces/maps/DerivedPlacement";
import type PageType from "@/app/lib/definitions/types/PageType";
import type ServerTranslator from "@/app/lib/definitions/types/ServerTranslator";
import { EditRecordDialog } from "@/app/features/records/EditRecordDialog";
import RowActionsMenu from "./RowActionsMenu";

interface EntityListRowActionsProps {
  pageType: PageType;
  item: ListItem;
  /** The domain's edit form for this row. */
  editForm: ReactNode;
  /** NPCs and deities: the placements, for "Posiziona sulla mappa". */
  placements: Record<number, DerivedPlacement> | null;
  locale: string;
  t: ServerTranslator;
}

/**
 * A row's "Modifica", then its "⋯" menu (SPEC-037 §5.6). Both keep the
 * row's name in their accessible name (TD-136).
 */
export default function EntityListRowActions({
  pageType,
  item,
  editForm,
  placements,
  locale,
  t,
}: EntityListRowActionsProps) {
  const id = item.id as number;
  const name = item.name as string;
  return (
    <>
      <EditRecordDialog
        triggerLabel={t("common.table.edit")}
        ariaLabel={t("common.table.editItem", { name })}
        title={t(listConfig[pageType].editModalTitleKey)}
      >
        {editForm}
      </EditRecordDialog>
      <RowActionsMenu
        pageType={pageType}
        id={id}
        name={name}
        exportHref={exportHref(pageType, locale, { id: String(id) })}
        {...(placements && {
          placement: {
            current: placements[id],
            unknownLabel: t("common.location.unknown"),
          },
        })}
      />
    </>
  );
}
