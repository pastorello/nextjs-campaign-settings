"use client";

import { useEffect, useMemo, useState } from "react";

import type RootPlace from "@/app/lib/definitions/interfaces/maps/RootPlace";
import type { NavigableChild } from "@/app/modules/maps/hooks/useNavigableChildren";
import toStackEntry, {
  type PlaceStackEntry,
} from "@/app/modules/maps/lib/utils/toStackEntry";

/**
 * Writes the place in view into the address bar (TD-82), so a map can be
 * linked and reopened: the page's `?place=` read path (SPEC-011 T4)
 * rebuilds the same stack. The root carries no param. `replaceState`, by
 * the DM's choice: back leaves the map rather than walking it hop by hop.
 */
function useStackInAddressBar(currentId: number | undefined, isRoot: boolean) {
  useEffect(() => {
    if (currentId === undefined) return;
    const params = new URLSearchParams(window.location.search);
    if (isRoot) params.delete("place");
    else params.set("place", String(currentId));
    const query = params.toString();
    window.history.replaceState(
      null,
      "",
      query ? `?${query}` : window.location.pathname
    );
  }, [currentId, isRoot]);
}

/**
 * The "which place is in view" stack behind `GeographyExplorer` (SPEC-004
 * §10 M7): a navigable pin pushes, "up" pops. A stack rather than a fetched
 * ancestor chain, because "how did I get here" only needs undoing one step
 * at a time. It is also the ancestor chain of the place in view, which
 * must not be offered as placeable on its own map (SPEC-017 T8).
 */
export function usePlaceStack(
  root: RootPlace,
  initialStack: PlaceStackEntry[] | undefined
) {
  const [stack, setStack] = useState<PlaceStackEntry[]>(
    initialStack ?? [toStackEntry(root)]
  );
  const current = stack[stack.length - 1] ?? stack[0];
  const isRoot = stack.length === 1;
  const ancestorIds = useMemo(() => stack.map((entry) => entry.id), [stack]);
  useStackInAddressBar(current?.id, isRoot);

  const descend = (child: NavigableChild) => {
    setStack((prev) => [...prev, toStackEntry(child)]);
  };

  const ascend = () => {
    setStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  };

  /** Patches the place in view in place, without re-fetching it. */
  const patchCurrent = (patch: Partial<PlaceStackEntry>) => {
    setStack((prev) => {
      const last = prev[prev.length - 1];
      if (!last) return prev;
      return [...prev.slice(0, -1), { ...last, ...patch }];
    });
  };

  return {
    current,
    parent: isRoot ? undefined : stack[stack.length - 2],
    isRoot,
    ancestorIds,
    descend,
    ascend,
    patchCurrent,
  };
}
