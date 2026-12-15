// SPEC-038 §5.1: the files exempt from the 14px text floor. Only vendored map
// files the app never renders belong here — `MapMain` is not mounted, so
// neither are the panels only it draws, and `dropdown-menu` is reached only
// through `MapUser` (CLAUDE.md, 2026-07-22: unused is not dead, so they stay
// as inventory, untouched). A vendored file the app does render
// (`MapContextMenu`, `MapPOIPanel`, `MapErrorBoundary`) is held to the floor
// like any other. A new file is never added here; one the app starts
// rendering is removed and fixed.
export const TEXT_SIZE_ALLOW_LIST = [
  "app/modules/maps/components/map/MapDetailsPanel.tsx",
  "app/modules/maps/components/map/MapSearchBar.tsx",
  "app/modules/maps/components/map/MapTileSwitcher.tsx",
  "app/modules/maps/components/map/MapUser.tsx",
  "app/modules/maps/components/ui/dropdown-menu.tsx",
];
