"use client";

import { useEffect, useState, type RefObject } from "react";
import { useLeafletMap } from "@/app/modules/maps/hooks/useLeafletMap";

interface ScreenPosition {
  x: number;
  y: number;
}

/** A native modal dialog, or a Headless UI portal, contains the target. */
function insideModal(target: EventTarget | null): boolean {
  return (
    target instanceof Element &&
    target.closest("dialog[open], [data-headlessui-portal]") !== null
  );
}

/**
 * Keeps the place popover over its point while the map pans and zooms, and
 * closes it on Escape or on a press outside it.
 *
 * A popover the DM is reading stays open through a pan, unlike
 * `MapContextMenu`, whose position only mattered for the click that opened
 * it. A modal opened from the popover (attach, reveal, remove) renders at
 * `document.body`: Escape there closes that modal only, and a press in it is
 * not "outside".
 */
export function usePopoverAnchor({
  lat,
  lng,
  popoverRef,
  onClose,
}: {
  lat: number;
  lng: number;
  popoverRef: RefObject<HTMLDivElement | null>;
  onClose: () => void;
}): ScreenPosition | null {
  const map = useLeafletMap();
  const [screenPosition, setScreenPosition] = useState<ScreenPosition | null>(
    null
  );

  useEffect(() => {
    if (!map) return;
    const updatePosition = () => {
      const point = map.latLngToContainerPoint([lat, lng]);
      setScreenPosition({ x: point.x, y: point.y });
    };
    updatePosition();
    map.on("move", updatePosition);
    map.on("zoom", updatePosition);
    return () => {
      map.off("move", updatePosition);
      map.off("zoom", updatePosition);
    };
  }, [map, lat, lng]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !insideModal(event.target)) onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const popover = popoverRef.current;
      if (popover && !popover.contains(target) && !insideModal(target)) {
        onClose();
      }
    };
    // Deferred like `MapContextMenu`'s listener: the Leaflet click that
    // opened the popover would otherwise reach it and close it at once.
    const timeoutId = setTimeout(() => {
      document.addEventListener("mousedown", handleClickOutside);
    }, 0);
    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [onClose, popoverRef]);

  return screenPosition;
}
