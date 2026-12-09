"use client";

import { useEffect } from "react";
import { useLeafletMap } from "@/app/modules/maps/hooks/useLeafletMap";
import { applySelection } from "@/app/modules/maps/lib/utils/selectedLayer";

/**
 * Marks the layer tagged `selectedKey` as selected (SPEC-035 §5.6). The
 * markers are redrawn whenever their list refetches, which can happen while
 * a popover is open, so the class is re-applied whenever the map's panes
 * gain or lose an element, not only when the key changes.
 */
export function useSelectedMapLayer(selectedKey: string | null): void {
  const map = useLeafletMap();

  useEffect(() => {
    if (!map) return;
    const container = map.getContainer();
    applySelection(container, selectedKey);
    const observer = new MutationObserver(() =>
      applySelection(container, selectedKey)
    );
    observer.observe(container, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      applySelection(container, null);
    };
  }, [map, selectedKey]);
}
