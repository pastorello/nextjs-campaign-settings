"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import useGameSystem from "@/app/lib/hooks/useGameSystem";
import useReorder from "@/app/lib/hooks/useReorder";
import usePendingDelete from "@/app/lib/hooks/usePendingDelete";
import reorderAdventures from "@/app/lib/data/campaigns/reorderAdventures";
import deleteAdventureById from "@/app/lib/data/campaigns/deleteAdventureById";
import Adventure from "@/app/lib/definitions/interfaces/campaign/Adventure";
import ConfirmDeleteDialog from "@/app/features/records/dialogs/ConfirmDeleteDialog";
import SectionTitle from "@/app/components/typography/SectionTitle";
import { Button } from "@/app/components/buttons/Button";
import type { AdventureSceneProgress } from "@/app/lib/data/campaigns/fetchAdventureSceneProgress";

import AdventureForm from "./AdventureForm";
import AdventureLadderRow from "./AdventureLadderRow";
import CopyAdventureDialog, {
  type CopyDestination,
} from "./CopyAdventureDialog";

interface AdventureLadderProps {
  campaignId: number;
  adventures: Adventure[];
  progress: Record<number, AdventureSceneProgress>;
  /** The campaigns a copy may go to: active, of this campaign's system. */
  copyDestinations: CopyDestination[];
}

/**
 * The campaign page's main content (SPEC-013 §5.2): the adventures, in
 * position order, with a status control and a scene-completion readout per
 * row. Outside the metadata layer (ADR-0011) — there is no admin list page
 * for adventures, only this bespoke ladder.
 *
 * Reordering is two buttons per row rather than drag-and-drop: §9 settled
 * that the DM runs the app from a laptop, pointer or keyboard, never a
 * touch device, and up/down buttons are operable from either without a
 * dependency this app doesn't otherwise have.
 */
export default function AdventureLadder({
  campaignId,
  adventures,
  progress,
  copyDestinations,
}: AdventureLadderProps) {
  const t = useTranslations();
  const system = useGameSystem();
  const [isAdding, setIsAdding] = useState(false);
  const [pendingCopy, setPendingCopy] = useState<Adventure | null>(null);
  const positionOf = useReorder(adventures, (ids) =>
    reorderAdventures(campaignId, ids)
  );
  const { pendingDelete, setPendingDelete, isDeleting, confirmDelete } =
    usePendingDelete<Adventure>(
      (adventure) => deleteAdventureById(adventure.id),
      (adventure) => adventure.title
    );

  return (
    <div className="mt-8">
      <div className="mb-4 flex items-center justify-between">
        <SectionTitle>{t("adventure.ladder.title")}</SectionTitle>
        <Button onClick={() => setIsAdding(true)}>
          {t("adventure.ladder.addButton")}
        </Button>
      </div>

      {isAdding && (
        <div className="mb-6 rounded-lg border border-rule bg-surface-raised p-4">
          <AdventureForm
            campaignId={campaignId}
            nextPosition={(adventures.at(-1)?.position ?? 0) + 1}
            onCancel={() => setIsAdding(false)}
            onSaved={() => setIsAdding(false)}
          />
        </div>
      )}

      {adventures.length === 0 ? (
        <p>{t("adventure.ladder.emptyMessage")}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <LadderHeader />
            <tbody>
              {adventures.map((adventure, index) => (
                <AdventureLadderRow
                  key={adventure.id}
                  adventure={adventure}
                  progress={progress[adventure.id]}
                  move={positionOf(index)}
                  onCopy={() => setPendingCopy(adventure)}
                  onDelete={() => setPendingDelete(adventure)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pendingCopy && (
        <CopyAdventureDialog
          adventure={pendingCopy}
          destinations={copyDestinations}
          isStandaloneAllowed={system === "dnd5e"}
          system={system}
          onClose={() => setPendingCopy(null)}
        />
      )}

      {pendingDelete && (
        <ConfirmDeleteDialog
          name={pendingDelete.title}
          isPending={isDeleting}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => void confirmDelete()}
        />
      )}
    </div>
  );
}

const COLUMN_KEYS = [
  "adventure.fields.position.label",
  "adventure.fields.targetLevel.label",
  "adventure.fields.title.label",
  "adventure.fields.status.label",
  "adventure.ladder.columns.progress",
  "common.table.actions",
] as const;

function LadderHeader() {
  const t = useTranslations();
  return (
    <thead className="border-b-2 border-accent font-display text-sm uppercase tracking-[.08em] text-ink-muted">
      <tr>
        {COLUMN_KEYS.map((key) => (
          <th key={key} scope="col" className="px-3 py-2 font-medium">
            {t(key)}
          </th>
        ))}
      </tr>
    </thead>
  );
}
