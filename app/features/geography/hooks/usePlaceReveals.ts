"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

import fetchPlaceReveals from "@/app/lib/data/visibility/fetchPlaceReveals";
import setPlaceReveal from "@/app/lib/data/visibility/setPlaceReveal";
import type { PlaceKind } from "@/app/lib/data/visibility/placeTree";
import type PlaceReveals from "@/app/lib/definitions/interfaces/maps/PlaceReveals";
import { notifyError, notifySuccess } from "@/app/lib/notifications/notify";
import { resolveFirstFieldError } from "@/app/lib/utils/i18n/resolveFieldErrors";

function useRevealsRead(
  kind: PlaceKind,
  placeId: number,
  isOpen: boolean,
  version: number
) {
  const t = useTranslations("geography.revealDialog");
  const [reveals, setReveals] = useState<PlaceReveals | null>(null);
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    const load = async () => {
      try {
        const result = await fetchPlaceReveals({ kind, id: placeId });
        if (!cancelled) setReveals(result);
      } catch (error) {
        if (cancelled) return;
        console.error("Failed to read a place's reveals:", error);
        notifyError(t("failed"));
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `t` intentionally excluded: a parent re-render's new translator must not re-read the reveals.
  }, [isOpen, kind, placeId, version]);
  return { reveals, setReveals };
}

/**
 * Which campaigns see a place, and the per-campaign switch (SPEC-022 T6b).
 * A tick shows at once; every write is followed by a re-read, which undoes
 * a refused one and refreshes the "hidden by" hints without blanking.
 */
export function usePlaceReveals(
  kind: PlaceKind,
  placeId: number,
  isOpen: boolean
) {
  const t = useTranslations("geography.revealDialog");
  const tRoot = useTranslations();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [version, setVersion] = useState(0);
  const { reveals, setReveals } = useRevealsRead(
    kind,
    placeId,
    isOpen,
    version
  );

  const toggle = async (
    campaignId: number,
    campaign: string,
    revealed: boolean
  ) => {
    setBusyId(campaignId);
    setReveals((current) =>
      current === null
        ? current
        : {
            campaigns: current.campaigns.map((row) =>
              row.id === campaignId ? { ...row, revealed } : row
            ),
          }
    );
    try {
      const result = await setPlaceReveal({
        kind,
        id: placeId,
        campaignId,
        revealed,
      });
      if (!result.ok) {
        notifyError(
          resolveFirstFieldError(result.errors, tRoot) ?? t("failed")
        );
        return;
      }
      notifySuccess(t(revealed ? "revealed" : "hidden", { campaign }));
    } catch (error) {
      console.error("Failed to change a place's reveal:", error);
      notifyError(t("failed"));
    } finally {
      setBusyId(null);
      setVersion((current) => current + 1);
    }
  };

  return { reveals, busyId, toggle };
}
