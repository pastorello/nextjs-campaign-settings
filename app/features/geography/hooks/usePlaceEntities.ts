"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

import fetchEntitiesAtPlace from "@/app/lib/data/maps/fetchEntitiesAtPlace";
import assignNpcLocation from "@/app/lib/data/npc/assignLocation";
import assignDeityLocation from "@/app/lib/data/deities/assignLocation";
import { notifyError } from "@/app/lib/notifications/notify";
import type EntityAtPlace from "@/app/lib/definitions/interfaces/maps/EntityAtPlace";
import type AssignLocationInput from "@/app/lib/definitions/interfaces/maps/AssignLocationInput";
import type MutationResult from "@/app/lib/definitions/types/MutationResult";
import type { LinkableEntityType } from "@/app/modules/maps/types/poi";

/**
 * Which place's attachments to list — a zone's direct ones, or a
 * landmark's. The same discriminant `fetchEntitiesAtPlace` takes.
 */
export type EntityListTarget = { zoneId: number } | { poiId: number };

/**
 * Detaching is SPEC-008's assign mutation with both slots cleared (SPEC-016
 * §6): "no longer at this landmark" means back to the unattached pool, not
 * demoted to the enclosing zone.
 */
const ASSIGN_ACTIONS: Record<
  LinkableEntityType,
  (input: AssignLocationInput) => Promise<MutationResult>
> = {
  npc: assignNpcLocation,
  deity: assignDeityLocation,
};

export const entityRowKey = (entity: EntityAtPlace) =>
  `${entity.type}-${entity.id}`;

function useEntitiesAtPlace(target: EntityListTarget, refreshKey?: number) {
  const t = useTranslations("geography.popover");
  const [entities, setEntities] = useState<EntityAtPlace[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  // Primitives, not `target`: the caller builds that object inline.
  const zoneId = "zoneId" in target ? target.zoneId : null;
  const poiId = "poiId" in target ? target.poiId : null;

  useEffect(() => {
    let cancelled = false;
    const loadEntities = async () => {
      setIsLoading(true);
      try {
        const result = await fetchEntitiesAtPlace(
          poiId === null ? { zoneId: zoneId as number } : { poiId }
        );
        if (!cancelled) setEntities(result);
      } catch (error) {
        if (cancelled) return;
        console.error("Failed to load the entities at the place:", error);
        notifyError(t("errors.loadEntitiesFailed"));
        setEntities([]);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    void loadEntities();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `t` intentionally excluded: a new translator identity from a parent re-render must not refetch the list.
  }, [zoneId, poiId, refreshKey]);

  return { entities, setEntities, isLoading };
}

/**
 * The entities at a place and their detach action (SPEC-016 T3). A detach
 * updates local state rather than refetching: the server has just told us
 * the one row's outcome (§8).
 */
export function usePlaceEntities(
  target: EntityListTarget,
  refreshKey?: number
) {
  const t = useTranslations("geography.popover");
  const { entities, setEntities, isLoading } = useEntitiesAtPlace(
    target,
    refreshKey
  );
  const [detachingKey, setDetachingKey] = useState<string | null>(null);

  const detach = async (entity: EntityAtPlace) => {
    const key = entityRowKey(entity);
    setDetachingKey(key);
    try {
      const result = await ASSIGN_ACTIONS[entity.type]({
        id: entity.id,
        zoneId: null,
        poiId: null,
      });
      if (!result.ok) {
        notifyError(t("errors.detachFailed"));
        return;
      }
      setEntities((current) =>
        current.filter((candidate) => entityRowKey(candidate) !== key)
      );
    } catch (error) {
      console.error("Failed to detach the entity from the place:", error);
      notifyError(t("errors.detachFailed"));
    } finally {
      setDetachingKey(null);
    }
  };

  return { entities, isLoading, detachingKey, detach };
}
