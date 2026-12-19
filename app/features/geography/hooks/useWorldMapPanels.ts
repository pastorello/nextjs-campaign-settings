"use client";

import { useState } from "react";
import type { NavigableChild } from "@/app/modules/maps/hooks/useNavigableChildren";

/** The map-level dialogs `MapOptionsButton` opens, one at a time. */
export type WorldMapDialog = "upload" | "delete" | "grid" | "reveal";

/**
 * The map's own dialogs, the grid overlay's toggle and the place whose
 * "Modifica" panel is open (TD-104).
 *
 * The grid is off on every load and never persisted (SPEC-015 §9). The
 * edit panel is keyed on the whole `NavigableChild` it seeds from, so
 * editing another place mounts a fresh form. `WorldMap` is not remounted
 * when the DM moves to another map, so both reset then — adjusted during
 * render, not in an effect (`react-hooks/set-state-in-effect`).
 */
export function useWorldMapPanels(parentId: number) {
  const [openDialog, setOpenDialog] = useState<WorldMapDialog | null>(null);
  const [isGridVisible, setIsGridVisible] = useState(false);
  const [editingZone, setEditingZone] = useState<NavigableChild | null>(null);
  const [prevParentId, setPrevParentId] = useState(parentId);
  if (parentId !== prevParentId) {
    setPrevParentId(parentId);
    setEditingZone(null);
    setIsGridVisible(false);
  }
  return {
    openDialog,
    setOpenDialog,
    isGridVisible,
    toggleGrid: () => setIsGridVisible((visible) => !visible),
    editingZone,
    setEditingZone,
  };
}
