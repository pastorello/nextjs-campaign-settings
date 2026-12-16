"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { Link, useRouter } from "@/i18n/navigation";
import { dashboardPath } from "@/i18n/dashboardPath";
import useGameSystem from "@/app/lib/hooks/useGameSystem";
import reorderScenes from "@/app/lib/data/campaigns/reorderScenes";
import deleteSceneById from "@/app/lib/data/campaigns/deleteSceneById";
import setSceneAwarded from "@/app/lib/data/campaigns/setSceneAwarded";
import { SceneWithDetails } from "@/app/lib/data/campaigns/fetchAdventureWithScenes";
import { CurrencyUnit } from "@/app/lib/utils/currency/convertCurrency";
import { ResolvedOption } from "@/app/lib/definitions/types/SelectOption";
import { notifyError, notifySuccess } from "@/app/lib/notifications/notify";
import Modal from "@/app/ui/components/Modal";
import PageForm from "@/app/ui/forms/PageForm";
import BaseButton from "@/app/ui/buttons/BaseButton";
import ButtonSize from "@/app/ui/buttons/BaseButton/ButtonSize";
import ButtonVariant from "@/app/ui/buttons/BaseButton/ButtonVariant";
import IconType from "@/app/ui/buttons/BaseButton/IconType";
import SectionTitle from "@/app/ui/typography/SectionTitle";

import SceneForm from "./SceneForm";
import SceneCreatureList from "./SceneCreatureList";
import LootList from "./LootList";
import { DhEquipmentOptions } from "./LootForm";
import CheckOffControl from "./CheckOffControl";
import BattlePointsSummary from "./BattlePointsSummary";
import EncounterSummary from "./EncounterSummary";
import useEncounterAdjustments from "@/app/lib/hooks/useEncounterAdjustments";
import SceneKind from "@/app/lib/definitions/enums/campaign/SceneKind";
import renderRichText from "@/app/lib/utils/data/renderRichText";
import type GameSystem from "@/app/lib/definitions/GameSystem";

interface SceneListProps {
  /** SPEC-030: which system's scene fields to show and edit. */
  rulesSystem?: GameSystem;
  adventureId: number;
  scenes: SceneWithDetails[];
  currencyUnit: CurrencyUnit;
  zoneOptions: ResolvedOption<number>[];
  npcOptions: ResolvedOption<number>[];
  magicItemOptions: ResolvedOption<number>[];
  treasureOptions: ResolvedOption<number>[];
  /** SPEC-030 T3, Daggerheart only: what a creature row may price. */
  adversaryOptions?: ResolvedOption<number>[];
  /** SPEC-030 T4, Daggerheart only: what a loot row may link. */
  equipmentOptions?: DhEquipmentOptions;
  /** The party a fight's Battle Point budget is built from. */
  partySize?: number;
  /** The adventure's tier, below which an adversary suggests the +1. */
  adventureTier?: number;
  /** SPEC-031, 5e: the level a fight's XP budget is read at. */
  targetLevel?: number;
}

function zoneName(
  zoneOptions: ResolvedOption<number>[],
  zoneId: number | null
): string | null {
  if (zoneId === null) return null;
  return zoneOptions.find((option) => option.value === zoneId)?.label ?? null;
}

/**
 * An adventure's scenes, in position order (SPEC-013 §5.3/§5.4, T8) — the
 * adventure page's main content. Each scene nests its own creatures and
 * loot (`SceneCreatureList`/`LootList`), edited inline. Outside the
 * metadata layer (ADR-0011), same shape as `AdventureLadder`.
 *
 * A fight is priced from its counted rows and the page's party size
 * (SPEC-031 §5.C) when `EncounterAdjustmentsProvider` is above it, and from
 * the stored rows and `partySize` otherwise.
 */
export default function SceneList({
  rulesSystem = "dnd5e",
  adventureId,
  scenes,
  currencyUnit,
  zoneOptions,
  npcOptions,
  magicItemOptions,
  treasureOptions,
  adversaryOptions = [],
  equipmentOptions,
  partySize = 4,
  adventureTier = 1,
  targetLevel = 1,
}: SceneListProps) {
  const t = useTranslations();
  const adjustments = useEncounterAdjustments();
  const pricedPartySize = adjustments?.partySize ?? partySize;
  const counted = (scene: SceneWithDetails) =>
    adjustments?.countedRows(scene.creatures) ?? scene.creatures;
  const router = useRouter();
  const system = useGameSystem();

  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<SceneWithDetails | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState(false);

  async function moveScene(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= scenes.length) return;

    const reordered = [...scenes];
    const [moved] = reordered.splice(index, 1);
    if (!moved) return;
    reordered.splice(targetIndex, 0, moved);

    try {
      const result = await reorderScenes(
        adventureId,
        reordered.map((scene) => scene.id)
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
      await deleteSceneById(pendingDelete.id);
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
        <SectionTitle>{t("scene.list.title")}</SectionTitle>
        <BaseButton onClick={() => setIsAdding(true)} size={ButtonSize.small}>
          {t("scene.list.addButton")}
        </BaseButton>
      </div>

      {isAdding && (
        <div className="mb-6 rounded-lg border border-rule bg-surface-raised p-4">
          <SceneForm
            rulesSystem={rulesSystem}
            adventureId={adventureId}
            nextPosition={scenes.length + 1}
            zoneOptions={zoneOptions}
            onCancel={() => setIsAdding(false)}
            onSaved={() => setIsAdding(false)}
          />
        </div>
      )}

      {scenes.length === 0 ? (
        <p>{t("scene.list.emptyMessage")}</p>
      ) : (
        <ul className="space-y-4">
          {scenes.map((scene, index) => (
            <li
              key={scene.id}
              className="rounded-lg border border-rule bg-surface-raised p-4"
            >
              {editingId === scene.id ? (
                <SceneForm
                  rulesSystem={rulesSystem}
                  adventureId={adventureId}
                  nextPosition={scene.position}
                  zoneOptions={zoneOptions}
                  scene={scene}
                  onCancel={() => setEditingId(null)}
                  onSaved={() => setEditingId(null)}
                />
              ) : (
                <>
                  <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                    <div className="grow basis-64">
                      <span className="mr-2 rounded-full border border-ornament px-2 py-0.5 text-sm font-medium uppercase text-ornament">
                        {t(`scene.kinds.${scene.kind}`)}
                      </span>
                      <h3 className="inline font-display text-lg font-semibold">
                        {scene.title}
                      </h3>
                      {scene.description && (
                        <div className="mt-1 text-sm text-ink-muted">
                          {renderRichText(scene.description)}
                        </div>
                      )}
                      {rulesSystem === "daggerheart" ? (
                        <>
                          {scene.milestone && (
                            <p className="mt-1 text-sm font-medium text-milestone">
                              {t("scene.milestone")}
                            </p>
                          )}
                          {scene.kind === SceneKind.Fight && (
                            <BattlePointsSummary
                              creatures={counted(scene)}
                              partySize={pricedPartySize}
                              adventureTier={adventureTier}
                              adjustments={scene.battleAdjustments ?? []}
                            />
                          )}
                        </>
                      ) : (
                        <p className="mt-1 text-sm text-ink-muted">
                          {t("scene.fields.xpAward.label")}
                          {": "}
                          {scene.xpAward === null ? "—" : scene.xpAward}
                          {scene.grantsHeroPoint &&
                            ` · ${t("scene.fields.grantsHeroPoint.label")}`}
                        </p>
                      )}
                      {rulesSystem === "dnd5e" &&
                        scene.kind === SceneKind.Fight && (
                          <EncounterSummary
                            creatures={counted(scene)}
                            partySize={pricedPartySize}
                            targetLevel={targetLevel}
                          />
                        )}
                      {adjustments?.isAdjusted(scene.creatures) && (
                        <div className="mt-1">
                          <BaseButton
                            onClick={() =>
                              adjustments.resetCreatures(
                                scene.creatures.map((creature) => creature.id)
                              )
                            }
                            size={ButtonSize.small}
                            variant={ButtonVariant.secondary}
                            ariaLabel={t("scene.encounter.resetLabel", {
                              title: scene.title,
                            })}
                          >
                            {t("scene.encounter.reset")}
                          </BaseButton>
                        </div>
                      )}
                      <p className="mt-1 text-sm">
                        {scene.zoneId !== null ? (
                          <Link
                            href={dashboardPath(
                              system,
                              `/geography?place=${scene.zoneId}`
                            )}
                            className="text-accent underline"
                          >
                            {zoneName(zoneOptions, scene.zoneId) ??
                              t("scene.place.viewMap")}
                          </Link>
                        ) : (
                          <span className="text-ink-muted">
                            {t("scene.place.unassigned")}
                          </span>
                        )}
                      </p>
                      <div className="mt-2 max-w-[140px]">
                        <CheckOffControl
                          label={
                            rulesSystem === "daggerheart"
                              ? t("scene.checkOff.played")
                              : t("scene.checkOff.label")
                          }
                          checked={scene.awarded}
                          onToggle={(next) => setSceneAwarded(scene.id, next)}
                          errorMessage={t("common.checkOff.failed")}
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1">
                      <BaseButton
                        onClick={() => void moveScene(index, -1)}
                        disabled={index === 0}
                        size={ButtonSize.small}
                        variant={ButtonVariant.secondary}
                        icon={IconType.chevronUp}
                        ariaLabel={t("scene.list.moveUp", {
                          title: scene.title,
                        })}
                      />
                      <BaseButton
                        onClick={() => void moveScene(index, 1)}
                        disabled={index === scenes.length - 1}
                        size={ButtonSize.small}
                        variant={ButtonVariant.secondary}
                        icon={IconType.chevronDown}
                        ariaLabel={t("scene.list.moveDown", {
                          title: scene.title,
                        })}
                      />
                      <BaseButton
                        onClick={() => setEditingId(scene.id)}
                        size={ButtonSize.small}
                        variant={ButtonVariant.secondary}
                      >
                        {t("common.table.edit")}
                      </BaseButton>
                      <BaseButton
                        onClick={() => setPendingDelete(scene)}
                        size={ButtonSize.small}
                        variant={ButtonVariant.danger}
                      >
                        {t("common.form.delete")}
                      </BaseButton>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 border-t border-rule pt-3 md:grid-cols-2">
                    <SceneCreatureList
                      rulesSystem={rulesSystem}
                      sceneId={scene.id}
                      creatures={scene.creatures}
                      npcOptions={npcOptions}
                      adversaryOptions={adversaryOptions}
                      partySize={partySize}
                      isFight={scene.kind === SceneKind.Fight}
                    />
                    <LootList
                      rulesSystem={rulesSystem}
                      {...(equipmentOptions && { equipmentOptions })}
                      sceneId={scene.id}
                      loot={scene.loot}
                      currencyUnit={currencyUnit}
                      magicItemOptions={magicItemOptions}
                      treasureOptions={treasureOptions}
                    />
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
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
