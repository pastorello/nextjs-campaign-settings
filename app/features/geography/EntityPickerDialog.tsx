"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

import { Field } from "@/app/components/forms/Field";
import { Select } from "@/app/components/forms/Select";
import { Dialog } from "@/app/components/overlays/Dialog";
import fetchLinkableEntities, {
  type LinkableEntityOption,
} from "@/app/lib/data/maps/fetchLinkableEntities";
import { LINKABLE_ENTITY_TYPES } from "@/app/modules/maps/constants/linkable-entities";
import type { LinkableEntityType } from "@/app/modules/maps/types/poi";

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
  const [entityType, setEntityType] = useState<LinkableEntityType | null>(null);
  const { options, isLoading } = useLinkableEntities(entityType);

  return (
    <Dialog title={tAttach("trigger")} size="sm" onClose={onCancel}>
      <div className="flex flex-col gap-2">
        <Field label={tAttach("typeLabel")}>
          {(control) => (
            <Select
              {...control}
              value={entityType}
              onChange={setEntityType}
              placeholder={tAttach("typePlaceholder")}
              options={LINKABLE_ENTITY_TYPES.map((type) => ({
                value: type.id,
                label: t(type.labelKey),
              }))}
            />
          )}
        </Field>
        {entityType !== null && (
          <Field label={tAttach("entityLabel")}>
            {(control) => (
              <Select
                {...control}
                value={null}
                disabled={isLoading}
                onChange={(id) => {
                  const entity = options.find((option) => option.id === id);
                  if (entity) onPick(entityType, entity);
                }}
                placeholder={
                  isLoading ? t("common.loading") : tAttach("entityPlaceholder")
                }
                options={options.map((option) => ({
                  value: option.id,
                  label: option.name,
                }))}
              />
            )}
          </Field>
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
