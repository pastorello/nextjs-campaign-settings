/**
 * Component prop type definitions
 */

import type { ReactNode } from "react";
import type { Icon as LeafletIcon } from "leaflet";

/**
 * LeafletMap component props
 */
export interface LeafletMapProps {
  center?: [number, number];
  zoom?: number;
  minZoom?: number;
  maxZoom?: number;
  /** Leaflet's `zoomSnap` — `0` allows any fractional zoom. Leaflet's default (1) when omitted. */
  zoomSnap?: number;
  /** Leaflet's `maxBoundsViscosity` — `1` stops a drag at the `maxBounds` edge. Leaflet's default (0) when omitted. */
  maxBoundsViscosity?: number;
  className?: string;
  children?: ReactNode;
  onClick?: (lat: number, lng: number) => void;
  onMouseMove?: (lat: number, lng: number) => void;
  cursorStyle?: string;
}

/**
 * LeafletTileLayer component props
 */
export interface LeafletTileLayerProps {
  url: string;
  attribution?: string;
  maxZoom?: number;
  subdomains?: string[];
}

/**
 * LeafletMarker component props
 */
export interface LeafletMarkerProps {
  position: [number, number];
  icon?: LeafletIcon | undefined;
  popup?: string | ReactNode;
  draggable?: boolean;
  onDragEnd?: (position: [number, number]) => void;
}

/**
 * DockContainer component props
 */
export interface DockContainerProps {
  children: ReactNode;
  position?: "bottom" | "top";
  className?: string;
}

/**
 * DockButton component props
 */
export interface DockButtonProps {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
}

/**
 * Base map option for chooser
 */
export interface BaseMapOption {
  id: string;
  name: string;
  url: string;
  attribution: string;
  preview?: string;
}

/**
 * BaseMapChooser component props
 */
export interface BaseMapChooserProps {
  options: BaseMapOption[];
  activeId: string;
  onChange: (id: string) => void;
}
