/**
 * POI category configurations
 */

import type {
  POICategory,
  POICategoryConfig,
} from "@/app/modules/maps/types/poi";

export const POI_CATEGORIES: POICategoryConfig[] = [
  {
    id: "food-drink",
    labelKey: "geography.poiCategories.foodDrink",
    // burnt orange — the `landmark-food-drink` token (SPEC-035 T6).
    markerBgClass: "bg-landmark-food-drink",
    iconClass: "text-landmark-food-drink",
    tintClass: "bg-landmark-food-drink/15",
    icon: "🍽️",
  },
  {
    id: "shopping",
    labelKey: "geography.poiCategories.shopping",
    // plum — the `landmark-shopping` token (SPEC-035 T6).
    markerBgClass: "bg-landmark-shopping",
    iconClass: "text-landmark-shopping",
    tintClass: "bg-landmark-shopping/15",
    icon: "🛍️",
  },
  {
    id: "transport",
    labelKey: "geography.poiCategories.transport",
    // woad blue — the `landmark-transport` token (SPEC-035 T6).
    markerBgClass: "bg-landmark-transport",
    iconClass: "text-landmark-transport",
    tintClass: "bg-landmark-transport/15",
    icon: "🚌",
  },
  {
    id: "lodging",
    labelKey: "geography.poiCategories.lodging",
    // teal — the `landmark-lodging` token (SPEC-035 T6).
    markerBgClass: "bg-landmark-lodging",
    iconClass: "text-landmark-lodging",
    tintClass: "bg-landmark-lodging/15",
    icon: "🏨",
  },
  {
    id: "health",
    labelKey: "geography.poiCategories.health",
    // madder red — the `landmark-health` token (SPEC-035 T6).
    markerBgClass: "bg-landmark-health",
    iconClass: "text-landmark-health",
    tintClass: "bg-landmark-health/15",
    icon: "🏥",
  },
  {
    id: "entertainment",
    labelKey: "geography.poiCategories.entertainment",
    // ochre — the `landmark-entertainment` token (SPEC-035 T6).
    markerBgClass: "bg-landmark-entertainment",
    iconClass: "text-landmark-entertainment",
    tintClass: "bg-landmark-entertainment/15",
    icon: "🎭",
  },
  {
    id: "nature",
    labelKey: "geography.poiCategories.nature",
    // forest green — the `landmark-nature` token (SPEC-035 T6).
    markerBgClass: "bg-landmark-nature",
    iconClass: "text-landmark-nature",
    tintClass: "bg-landmark-nature/15",
    icon: "🌳",
  },
  {
    id: "services",
    labelKey: "geography.poiCategories.services",
    // slate indigo — the `landmark-services` token (SPEC-035 T6).
    markerBgClass: "bg-landmark-services",
    iconClass: "text-landmark-services",
    tintClass: "bg-landmark-services/15",
    icon: "🔧",
  },
  {
    id: "education",
    labelKey: "geography.poiCategories.education",
    // sea green — the `landmark-education` token (SPEC-035 T6).
    markerBgClass: "bg-landmark-education",
    iconClass: "text-landmark-education",
    tintClass: "bg-landmark-education/15",
    icon: "🎓",
  },
  {
    id: "religion",
    labelKey: "geography.poiCategories.religion",
    // umber — the `landmark-religion` token (SPEC-035 T6).
    markerBgClass: "bg-landmark-religion",
    iconClass: "text-landmark-religion",
    tintClass: "bg-landmark-religion/15",
    icon: "⛪",
  },
  {
    id: "business",
    labelKey: "geography.poiCategories.business",
    // stone grey — the `landmark-business` token (SPEC-035 T6).
    markerBgClass: "bg-landmark-business",
    iconClass: "text-landmark-business",
    tintClass: "bg-landmark-business/15",
    icon: "💼",
  },
  {
    id: "tourism",
    labelKey: "geography.poiCategories.tourism",
    // rose madder — the `landmark-tourism` token (SPEC-035 T6).
    markerBgClass: "bg-landmark-tourism",
    iconClass: "text-landmark-tourism",
    tintClass: "bg-landmark-tourism/15",
    icon: "📸",
  },
  {
    id: "emergency",
    labelKey: "geography.poiCategories.emergency",
    // vermilion — the `landmark-emergency` token (SPEC-035 T6).
    markerBgClass: "bg-landmark-emergency",
    iconClass: "text-landmark-emergency",
    tintClass: "bg-landmark-emergency/15",
    icon: "🚨",
  },
  {
    id: "utilities",
    labelKey: "geography.poiCategories.utilities",
    // charcoal — the `landmark-utilities` token (SPEC-035 T6).
    markerBgClass: "bg-landmark-utilities",
    iconClass: "text-landmark-utilities",
    tintClass: "bg-landmark-utilities/15",
    icon: "⚡",
  },
];

/**
 * Get category config by ID
 */
export function getCategoryById(id: string): POICategoryConfig | undefined {
  return POI_CATEGORIES.find((cat) => cat.id === id);
}

/**
 * Narrows a raw string to `POICategory`. `poi.category` is a plain `TEXT`
 * column with no database-level enum (SPEC-002 §6), so a row read back is
 * only a `string` as far as the type system knows — this is where it gets
 * checked against the list the app actually recognises.
 */
export function isPOICategory(value: string): value is POICategory {
  return POI_CATEGORIES.some((cat) => cat.id === value);
}

/** The `business` category's classes: the fallback for an unknown id. */
const FALLBACK = {
  markerBgClass: "bg-landmark-business",
  iconClass: "text-landmark-business",
  tintClass: "bg-landmark-business/15",
};

/**
 * Get category marker Tailwind background class by ID (CLAUDE.md rule #8 —
 * the Leaflet marker's raw HTML string takes literal class names, which
 * Tailwind's content scanner picks up from this file).
 */
export function getCategoryMarkerBgClass(id: string): string {
  return getCategoryById(id)?.markerBgClass ?? FALLBACK.markerBgClass;
}

/** The category's colour as a text class, for its icon in a list. */
export function getCategoryIconClass(id: string): string {
  return getCategoryById(id)?.iconClass ?? FALLBACK.iconClass;
}

/** The category's 15% tint as a background class, behind that icon. */
export function getCategoryTintClass(id: string): string {
  return getCategoryById(id)?.tintClass ?? FALLBACK.tintClass;
}
