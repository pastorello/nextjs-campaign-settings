"use client";

import { useCallback, useOptimistic, useTransition } from "react";
import { useTranslations } from "next-intl";

import { pinKey } from "@/app/lib/config/pins/pinnableDomains";
import reorderPins from "@/app/lib/data/pins/reorderPins";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import type PinnedEntry from "@/app/lib/definitions/types/PinnedEntry";
import { notifyError } from "@/app/lib/notifications/notify";

import PinnedRow from "./PinnedRow";
import PinnedRowControls from "./PinnedRowControls";
import PinsContext, { type RenderPinToggle } from "./PinsContext";

/**
 * The quick-reference panel's list (SPEC-040 §5.2–§5.3): every pin of the
 * system in the DM's order, one list across domains. Each record is drawn by
 * its own list row (`PinnedRow`); where that row draws its pin toggle, the
 * `PinsContext` here draws the panel's controls instead.
 *
 * Moving a row saves the whole order at once (`reorderPins`) and shows it
 * before the server answers; a refused or failed save puts the order back
 * and says so in the error toast.
 */
export default function QuickReferenceList({
  system,
  entries,
}: {
  system: GameSystem;
  entries: PinnedEntry[];
}) {
  const t = useTranslations("quickReference.panel");
  const [order, setOrder] = useOptimistic(entries);
  const [, startTransition] = useTransition();

  const move = useCallback(
    (index: number, delta: -1 | 1) => {
      const target = index + delta;
      if (target < 0 || target >= order.length) return;
      const next = [...order];
      const [moved] = next.splice(index, 1);
      if (!moved) return;
      next.splice(target, 0, moved);
      startTransition(async () => {
        setOrder(next);
        try {
          const result = await reorderPins(
            system,
            next.map((entry) => entry.pinId)
          );
          if (!result.ok) notifyError(t("reorderFailed"));
        } catch (error) {
          console.error("Reordering the quick reference failed:", error);
          notifyError(t("reorderFailed"));
        }
      });
    },
    [order, setOrder, system, t]
  );

  const renderControls = useCallback<RenderPinToggle>(
    (domain, id) => {
      const index = order.findIndex(
        (entry) => pinKey(entry.domain, entry.item.id) === pinKey(domain, id)
      );
      const entry = order[index];
      if (!entry) return null;
      return (
        <PinnedRowControls
          system={system}
          domain={domain}
          recordId={id}
          name={entry.item.name}
          isFirst={index === 0}
          isLast={index === order.length - 1}
          onMove={(delta) => move(index, delta)}
        />
      );
    },
    [order, system, move]
  );

  return (
    <PinsContext.Provider value={renderControls}>
      <ol
        aria-label={t("list")}
        className="list-none"
        data-testid="pinned-rows"
      >
        {order.map((entry) => (
          <li key={entry.pinId}>
            <PinnedRow entry={entry} />
          </li>
        ))}
      </ol>
    </PinsContext.Provider>
  );
}
