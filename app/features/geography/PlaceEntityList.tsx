"use client";

import { Eyebrow } from "@/app/components/typography/Eyebrow";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";

import Thumbnail from "@/app/components/images/Thumbnail";
import {
  entityRowKey,
  usePlaceEntities,
  type EntityListTarget,
} from "./hooks/usePlaceEntities";

export type { EntityListTarget };

interface PlaceEntityListProps {
  target: EntityListTarget;
  /** Bumped by the caller to refetch after an attach made elsewhere. */
  refreshKey?: number | undefined;
  /** A player's popover (SPEC-022 T7): the list, without the detach Xs. */
  readOnly?: boolean | undefined;
}

/**
 * The entities present at a place, inside its popover (SPEC-016 T3, §5) —
 * each with its portrait thumbnail (SPEC-020 T5) and an X that detaches it
 * back to the unattached pool. Zone and landmark popovers share it; only
 * the target differs.
 */
export default function PlaceEntityList({
  target,
  refreshKey,
  readOnly = false,
}: PlaceEntityListProps) {
  const t = useTranslations("geography.popover");
  const { entities, isLoading, detachingKey, detach } = usePlaceEntities(
    target,
    refreshKey
  );

  return (
    <section className="mb-3">
      <Eyebrow as="h4" className="mb-1">
        {t("entities")}
      </Eyebrow>

      {isLoading ? (
        <p className="text-sm text-ink-muted">{t("entitiesLoading")}</p>
      ) : entities.length === 0 ? (
        <p className="text-sm text-ink-muted">{t("entitiesEmpty")}</p>
      ) : (
        // Scrolls within the popover so the actions below stay visible
        // however long the list gets (§5 edge cases).
        <ul className="max-h-48 overflow-y-auto">
          {entities.map((entity) => (
            <li
              key={entityRowKey(entity)}
              className="flex items-center justify-between gap-2 py-0.5"
            >
              <span className="flex min-w-0 items-center gap-2">
                <Thumbnail
                  image={entity.image}
                  name={entity.name}
                  isDecorative
                />
                <span className="truncate text-sm text-ink">{entity.name}</span>
              </span>
              {!readOnly && (
                <button
                  type="button"
                  disabled={detachingKey === entityRowKey(entity)}
                  onClick={() => void detach(entity)}
                  aria-label={t("detach", { name: entity.name })}
                  className="rounded p-1 text-ink-muted hover:bg-surface-alt hover:text-danger disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
