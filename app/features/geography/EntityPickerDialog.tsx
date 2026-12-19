"use client";

import { useEffect, useId, useState } from "react";
import { useTranslations } from "next-intl";

import { Dialog } from "@/app/components/overlays/Dialog";
import fetchLinkableEntities, {
  type LinkableEntityOption,
} from "@/app/lib/data/maps/fetchLinkableEntities";
import { LINKABLE_ENTITY_TYPES } from "@/app/modules/maps/constants/linkable-entities";
import type { LinkableEntityType } from "@/app/modules/maps/types/poi";

const SELECT_CLASSES =
  "w-full px-3 py-2 border border-rule-strong rounded-lg bg-surface-raised text-ink text-sm disabled:opacity-50";

function useLinkableEntities(entityType: LinkableEntityType | null) {
  const [options, setOptions] = useState<LinkableEntityOption[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  useEffect(() => {
    if (entityType === null) return;
    const loadOptions = async () => {
      setOptions([]);
      setIsLoading(true);
      try {
        setOptions(await fetchLinkableEntities(entityType));
      } finally {
        setIsLoading(false);
      }
    };
    void loadOptions();
  }, [entityType]);
  return { options, isLoading };
}

interface EntityPickerDialogProps {
  onPick: (type: LinkableEntityType, entity: LinkableEntityOption) => void;
  onCancel: () => void;
}

/**
 * The first step of attaching from the map (SPEC-008 T5): no entity is in
 * context yet, so the DM picks a kind, then one of that kind.
 */
export default function EntityPickerDialog({
  onPick,
  onCancel,
}: EntityPickerDialogProps) {
  const t = useTranslations();
  const tAttach = useTranslations("geography.attachEntity");
  const tForm = useTranslations("common.form");
  const id = useId();
  const [entityType, setEntityType] = useState<LinkableEntityType | null>(null);
  const { options, isLoading } = useLinkableEntities(entityType);

  return (
    <Dialog title={tAttach("trigger")} size="sm" onClose={onCancel}>
      <div className="flex flex-col gap-2">
        <div>
          <label htmlFor={`${id}-type`} className="text-sm text-ink">
            {tAttach("typeLabel")}
          </label>
          <select
            id={`${id}-type`}
            value={entityType ?? ""}
            onChange={(event) => {
              const value = event.target.value;
              setEntityType(
                value === "" ? null : (value as LinkableEntityType)
              );
            }}
            className={SELECT_CLASSES}
          >
            <option value="">{tAttach("typePlaceholder")}</option>
            {LINKABLE_ENTITY_TYPES.map((type) => (
              <option key={type.id} value={type.id}>
                {t(type.labelKey)}
              </option>
            ))}
          </select>
        </div>
        {entityType !== null && (
          <div>
            <label htmlFor={`${id}-entity`} className="text-sm text-ink">
              {tAttach("entityLabel")}
            </label>
            <select
              id={`${id}-entity`}
              value=""
              disabled={isLoading}
              onChange={(event) => {
                const option = options.find(
                  (candidate) => String(candidate.id) === event.target.value
                );
                if (option) onPick(entityType, option);
              }}
              className={SELECT_CLASSES}
            >
              <option value="">
                {isLoading ? t("common.loading") : tAttach("entityPlaceholder")}
              </option>
              {options.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <button
          type="button"
          onClick={onCancel}
          className="self-end text-sm text-ink-muted hover:underline"
        >
          {tForm("cancel")}
        </button>
      </div>
    </Dialog>
  );
}
