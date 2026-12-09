"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { Link, useRouter } from "@/i18n/navigation";
import { dashboardPath } from "@/i18n/dashboardPath";
import useGameSystem from "@/app/lib/hooks/useGameSystem";
import updateAdventure from "@/app/lib/data/campaigns/updateAdventure";
import reorderAdventures from "@/app/lib/data/campaigns/reorderAdventures";
import deleteAdventureById from "@/app/lib/data/campaigns/deleteAdventureById";
import adventureStatuses from "@/app/lib/config/campaigns/adventure-statuses";
import Adventure from "@/app/lib/definitions/interfaces/campaign/Adventure";
import AdventureStatus from "@/app/lib/definitions/enums/campaign/AdventureStatus";
import { notifyError, notifySuccess } from "@/app/lib/notifications/notify";
import resolveOptions from "@/app/lib/utils/data/resolveOptions";
import Select from "@/app/ui/forms/inputs/Select";
import Modal from "@/app/ui/components/Modal";
import PageForm from "@/app/ui/forms/PageForm";
import BaseButton from "@/app/ui/buttons/BaseButton";
import ButtonSize from "@/app/ui/buttons/BaseButton/ButtonSize";
import ButtonVariant from "@/app/ui/buttons/BaseButton/ButtonVariant";
import IconType from "@/app/ui/buttons/BaseButton/IconType";
import SectionTitle from "@/app/ui/typography/SectionTitle";
import type { AdventureSceneProgress } from "@/app/lib/data/campaigns/fetchAdventureSceneProgress";

import AdventureForm from "./AdventureForm";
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
  const router = useRouter();
  const system = useGameSystem();

  const [isAdding, setIsAdding] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Adventure | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [pendingCopy, setPendingCopy] = useState<Adventure | null>(null);

  const statusOptions = resolveOptions(adventureStatuses, t);

  async function handleStatusChange(adventure: Adventure, status: string) {
    const result = await updateAdventure({
      id: adventure.id,
      status: status as AdventureStatus,
    } as Adventure);

    if (!result.ok) {
      notifyError(t("common.deleteButton.deleteFailed"));
      return;
    }
    router.refresh();
  }

  async function moveAdventure(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= adventures.length) return;

    const reordered = [...adventures];
    const [moved] = reordered.splice(index, 1);
    if (!moved) return;
    reordered.splice(targetIndex, 0, moved);

    try {
      const result = await reorderAdventures(
        campaignId,
        reordered.map((adventure) => adventure.id)
      );

      if (!result.ok) {
        notifyError(t("common.reorder.failed"));
        return;
      }
      router.refresh();
    } catch {
      notifyError(t("common.reorder.failed"));
    }
  }

  async function handleDelete() {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      await deleteAdventureById(pendingDelete.id);
      notifySuccess(
        t("common.deleteButton.deleted", { name: pendingDelete.title })
      );
      setPendingDelete(null);
      router.refresh();
    } catch {
      notifyError(t("common.deleteButton.deleteFailed"));
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="mt-8">
      <div className="mb-4 flex items-center justify-between">
        <SectionTitle>{t("adventure.ladder.title")}</SectionTitle>
        <BaseButton onClick={() => setIsAdding(true)} size={ButtonSize.small}>
          {t("adventure.ladder.addButton")}
        </BaseButton>
      </div>

      {isAdding && (
        <div className="mb-6 rounded-lg border border-rule bg-surface-raised p-4">
          <AdventureForm
            campaignId={campaignId}
            nextPosition={adventures.length + 1}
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
            <thead className="border-b-2 border-accent font-display text-[13px] uppercase tracking-[.08em] text-ink-muted">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">
                  {t("adventure.fields.position.label")}
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  {t("adventure.fields.targetLevel.label")}
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  {t("adventure.fields.title.label")}
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  {t("adventure.fields.status.label")}
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  {t("adventure.ladder.columns.progress")}
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  {t("common.table.actions")}
                </th>
              </tr>
            </thead>
            <tbody>
              {adventures.map((adventure, index) => {
                const rowProgress = progress[adventure.id] ?? {
                  total: 0,
                  awarded: 0,
                };
                return (
                  <tr
                    key={adventure.id}
                    className="border-b border-rule even:bg-surface-alt last:border-none"
                  >
                    <td className="px-3 py-3">{adventure.position}</td>
                    <td className="px-3 py-3">{adventure.targetLevel}</td>
                    <td className="px-3 py-3">
                      <Link
                        href={dashboardPath(
                          system,
                          `/adventure/${adventure.id}`
                        )}
                        className="text-accent underline"
                      >
                        {adventure.title}
                      </Link>
                    </td>
                    <td className="px-3 py-3">
                      <Select
                        value={adventure.status}
                        options={statusOptions}
                        onChange={(value) =>
                          void handleStatusChange(adventure, String(value))
                        }
                      />
                    </td>
                    <td className="px-3 py-3">
                      {t("adventure.ladder.columns.progressReadout", {
                        awarded: rowProgress.awarded,
                        total: rowProgress.total,
                      })}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <BaseButton
                          onClick={() => void moveAdventure(index, -1)}
                          disabled={index === 0}
                          size={ButtonSize.small}
                          variant={ButtonVariant.secondary}
                          icon={IconType.chevronUp}
                          ariaLabel={t("adventure.ladder.moveUp", {
                            title: adventure.title,
                          })}
                        />
                        <BaseButton
                          onClick={() => void moveAdventure(index, 1)}
                          disabled={index === adventures.length - 1}
                          size={ButtonSize.small}
                          variant={ButtonVariant.secondary}
                          icon={IconType.chevronDown}
                          ariaLabel={t("adventure.ladder.moveDown", {
                            title: adventure.title,
                          })}
                        />
                        <BaseButton
                          onClick={() => setPendingCopy(adventure)}
                          size={ButtonSize.small}
                          variant={ButtonVariant.secondary}
                        >
                          {t("campaign.copy.button")}
                        </BaseButton>
                        <BaseButton
                          onClick={() => setPendingDelete(adventure)}
                          size={ButtonSize.small}
                          variant={ButtonVariant.danger}
                        >
                          {t("common.form.delete")}
                        </BaseButton>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {pendingCopy && (
        <CopyAdventureDialog
          adventure={pendingCopy}
          destinations={copyDestinations}
          allowStandalone={system === "dnd5e"}
          system={system}
          onClose={() => setPendingCopy(null)}
        />
      )}

      {pendingDelete && (
        <Modal
          isOpen={pendingDelete !== null}
          setIsOpen={(next) => {
            if (!next) setPendingDelete(null);
          }}
          title={t("common.deleteButton.confirmTitle", {
            name: pendingDelete.title,
          })}
          description={t("common.deleteButton.confirmDescription")}
          size="small"
        >
          <PageForm
            onCancel={() => setPendingDelete(null)}
            onSaveFinished={() => void handleDelete()}
            isSaving={isDeleting}
          />
        </Modal>
      )}
    </div>
  );
}
