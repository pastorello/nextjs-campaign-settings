"use client";

import { memo, useState, useCallback, useRef, useEffect, useMemo } from "react";
import Image from "next/image";
import {
  X,
  Plus,
  Upload,
  Download,
  Trash2,
  ArrowLeft,
  Save,
  Edit2,
  MapPin,
  XCircle,
} from "lucide-react";
import { Drawer } from "vaul";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import type { POI, POICategory, PlaceKind } from "@/app/modules/maps/types/poi";
import {
  POI_CATEGORIES,
  getCategoryIconClass,
  getCategoryTintClass,
} from "@/app/modules/maps/constants/poi-categories";
import {
  PLACE_KINDS,
  NAVIGABLE_PLACE_KINDS,
  isNavigablePlaceKind,
} from "@/app/modules/maps/constants/place-kinds";
import { formatDecimalDegrees } from "@/app/modules/maps/lib/utils/coordinates";
import {
  footprintCentre,
  type Footprint,
} from "@/app/modules/maps/lib/utils/footprint";
import {
  formatPercent,
  fromPercentPosition,
  hasUsableCorners,
  parsePercentInput,
  toPercentPosition,
  type MapCorners,
} from "@/app/modules/maps/lib/utils/percentPosition";
import { ALLOWED_IMAGE_CONTENT_TYPES } from "@/app/lib/storage/imageUploadRules";
import { Dialog } from "@/app/components/overlays/Dialog";
import RichTextInput from "@/app/features/records/forms/inputs/RichTextInput";
import ImageInput from "@/app/features/records/forms/inputs/ImageInput";
import zoneMeta from "@/app/lib/config/geography/zoneMeta";
import ZoneMetaField from "@/app/lib/definitions/enums/geography/ZoneMetaField";
import ClientResolvedRecordLinks from "@/app/features/richText/ClientResolvedRecordLinks";
import { Button } from "@/app/components/buttons/Button";

/**
 * A navigable place (`region`, `plane`, `city`, `dungeon`) under the current
 * parent (SPEC-004 M5, T2). `kind: "poi"` is deliberately not part of this —
 * it keeps going through `onAddPOI`, unchanged. See `createPlace.ts` for
 * why. `kind: "deity"`/`"npc"` variants existed here until SPEC-008 T5: the
 * map no longer creates a new pin for an entity, only attaches an existing
 * one to a place that already exists (§5) — see `AssignLocationModal`.
 */
export type AddPlaceInput = {
  kind: "region" | "plane" | "city" | "dungeon";
  title: string;
  lat: number;
  lng: number;
  description?: string;
  mapImage: string;
  // The rectangle this place casts on the parent's map (SPEC-009 T2),
  // present only when it was created by drawing an area rather than
  // clicking a point.
  footprint?: Footprint;
  // The place's picture (SPEC-020 T3), already uploaded — a `recordImage` id.
  imageId?: number;
};

interface MapPOIPanelProps {
  isOpen: boolean;
  onClose: () => void;
  pois: POI[];
  filterCategory?: POICategory | null;
  onAddPOI: (
    title: string,
    lat: number,
    lng: number,
    category: POICategory,
    description?: string
  ) => void;
  onUpdatePOI: (
    id: string,
    updates: Partial<Omit<POI, "id" | "createdAt">>
  ) => void;
  onDeletePOI: (id: string) => void;
  onClearAll: () => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onFlyTo: (poi: POI) => void;
  onRequestLocation?: () => void;
  onClearCoordinates?: () => void;
  onModeChange?: (mode: ViewMode) => void;
  isSelectingLocation?: boolean;
  initialLat?: number | undefined;
  initialLng?: number | undefined;
  cursorLat?: number | undefined;
  cursorLng?: number | undefined;
  // Control view mode from parent. `ViewMode`'s full range, including
  // "edit" — `MapPOIPanel` itself drives that transition (`handleEditMode`)
  // whenever an external mode is in force (TD-85: this used to be narrowed
  // to `"list" | "add"` here, so the caller had to cast a real "edit" value
  // down to a lie the compiler believed; see `WorldMap.tsx`'s
  // `handlePOIModeChange`).
  mode?: ViewMode;
  // Creates a navigable/deity/npc place under the current parent, returning
  // whether it succeeded and, on failure, the server's own refusal message
  // (SPEC-009 T2) — `createPlace` already names exactly what went wrong, so
  // this shows that instead of a generic fallback. Not optional: every
  // consumer of this panel is now scoped to a place (SPEC-004 M7), so there
  // is always a parent to attach to.
  onAddPlace: (
    input: AddPlaceInput
  ) => Promise<{ ok: boolean; error?: string }>;
  // A rectangle just finished drawing on the map (SPEC-009 T2) and is
  // waiting for this form: the kind selector narrows to the navigable
  // kinds, coordinate-picking is replaced by a read-only centre readout,
  // and `handleSave` derives `lat`/`lng` from the footprint itself.
  pendingFootprint?: Footprint | null;
  // The footprint above is no longer needed by the form — a successful
  // save, backing out to the list, or starting a fresh non-area add — so
  // the caller can drop it before it might otherwise attach itself to an
  // unrelated place.
  onFootprintConsumed?: () => void;
  // Opens the edit form pre-filled with this POI (SPEC-016 T7) — the place
  // popover's "Modifica" reaches `handleEditMode` from outside for the
  // first time; previously it was only ever called from `POIListItem`'s own
  // row, which nothing could reach (TD-85). The caller is expected to pair
  // this with `mode="edit"` and `isOpen`; this component only seeds the
  // form, it doesn't open the panel or force the mode itself.
  /**
   * The corners of the map image currently displayed, so a position can be
   * typed as a percentage of it (SPEC-025). `null` while no image is loaded:
   * the fields are then disabled with the reason, and clicking stays the only
   * way to place a marker.
   */
  mapCorners?: MapCorners | null;
  editTarget?: POI | null;
  /**
   * The position the open add/edit form holds, stored pair, or `null` when
   * it holds none, is placing an area, or has given way to the list (TD-149)
   * — for the map to draw, so typing a position moves a marker (SPEC-025
   * §5.2). Pass a stable function: it is called whenever that value changes.
   */
  onFormPositionChange?: (
    position: { lat: number; lng: number } | null
  ) => void;
  /**
   * A name to prefill the add form with (SPEC-026): the text the unplaced
   * pool's filter did not find, handed over by the context menu.
   */
  initialTitle?: string | null;
}

export type ViewMode = "list" | "add" | "edit";

interface POIFormData {
  kind: PlaceKind;
  title: string;
  description: string;
  lat: string;
  lng: string;
  category: POICategory;
  // Navigable kinds only — the file staged for upload, not yet sent anywhere.
  mapFile: File | null;
  // Navigable kinds only — the place's picture (SPEC-020 T3), uploaded as
  // soon as it is chosen, so this holds its `recordImage` id.
  imageId: number | null;
}

/**
 * POI List Item Component - Fixed: No nested buttons
 */
const POIListItem = memo(function POIListItem({
  poi,
  onEdit,
  onDelete,
  onFlyTo,
}: {
  poi: POI;
  onEdit: () => void;
  onDelete: () => void;
  onFlyTo: () => void;
}) {
  const t = useTranslations();
  const [isHovered, setIsHovered] = useState(false);
  const iconClass = getCategoryIconClass(poi.category);
  const tintClass = getCategoryTintClass(poi.category);

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="flex items-center gap-3 w-full px-4 py-3 hover:bg-surface-alt transition-colors group"
    >
      {/* Category Icon - Clickable to fly to */}
      <button
        onClick={onFlyTo}
        className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center hover:scale-110 transition-transform ${tintClass}`}
        title={t("geography.poiPanel.item.flyTo")}
      >
        <MapPin className={`h-5 w-5 ${iconClass}`} />
      </button>

      {/* Content - Clickable to fly to */}
      <button onClick={onFlyTo} className="flex-1 min-w-0 text-left">
        <div className="text-sm font-medium text-ink truncate">{poi.title}</div>
        <div className="text-sm text-ink-muted">
          {formatDecimalDegrees([poi.lat, poi.lng], 4)}
        </div>
      </button>

      {/* Actions (show on hover) - Separate buttons, not nested */}
      {isHovered && (
        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit();
            }}
            className="p-1.5 rounded hover:bg-surface-sunken transition-colors"
            title={t("geography.poiPanel.item.edit")}
          >
            <Edit2 className="h-4 w-4 text-ink-muted" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="p-1.5 rounded hover:bg-danger/20 transition-colors"
            title={t("geography.poiPanel.item.delete")}
          >
            <Trash2 className="h-4 w-4 text-danger" />
          </button>
        </div>
      )}
    </div>
  );
});

POIListItem.displayName = "POIListItem";

/**
 * MapPOIPanel - POI management panel
 *
 * Features:
 * - List view with category filtering
 * - Add/Edit POI forms
 * - Import/Export GeoJSON
 * - LocalStorage persistence
 * - Responsive (drawer on mobile, panel on desktop)
 * - Interactive coordinate selection
 */
export const MapPOIPanel = memo(function MapPOIPanel({
  isOpen,
  onClose,
  pois,
  filterCategory,
  onAddPOI,
  onUpdatePOI,
  onDeletePOI,
  onClearAll,
  onExport,
  onImport,
  onFlyTo,
  onRequestLocation,
  onClearCoordinates,
  onModeChange,
  isSelectingLocation: isSelectingLocationProp = false,
  initialLat,
  initialLng,
  cursorLat,
  cursorLng,
  mode: externalMode,
  onAddPlace,
  pendingFootprint = null,
  onFootprintConsumed,
  editTarget = null,
  mapCorners = null,
  onFormPositionChange,
  initialTitle = null,
}: MapPOIPanelProps) {
  const t = useTranslations();
  const [isMobile, setIsMobile] = useState(false);
  const [editingPOI, setEditingPOI] = useState<POI | null>(null);
  const [isSavingPlace, setIsSavingPlace] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const snapPoints = [0.4, 0.7, 1];
  // TD-20b: snapPoints is a fixed literal array declared above, with three elements.
  const [snap, setSnap] = useState<number | string | null>(snapPoints[1]!);

  // Detect mobile viewport
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Derive initial coordinates for form
  const initialLatStr = initialLat?.toFixed(6) || "";
  const initialLngStr = initialLng?.toFixed(6) || "";

  // Use external mode if provided, otherwise manage internally
  const [internalViewMode, setInternalViewMode] = useState<ViewMode>("list");
  const viewMode = externalMode || internalViewMode;
  const setViewMode = useCallback(
    (mode: ViewMode) => {
      if (externalMode && onModeChange) {
        // Notify parent of mode change
        onModeChange(mode);
      } else {
        // Manage internally
        setInternalViewMode(mode);
      }
    },
    [externalMode, onModeChange]
  );

  // Initialize form data - derive from props when available
  const initialFormData = useMemo<POIFormData>(
    () => ({
      kind: "poi",
      title: "",
      description: "",
      lat: initialLatStr,
      lng: initialLngStr,
      category: filterCategory || "food-drink",
      mapFile: null,
      imageId: null,
    }),
    [initialLatStr, initialLngStr, filterCategory]
  );

  const [formData, setFormData] = useState<POIFormData>(initialFormData);

  /**
   * SPEC-025 — the position as it is typed: a percentage of the map image,
   * across and down, while `formData.lat`/`lng` keep the stored pair the map
   * itself works in. The draft is what the fields show, so a half-typed
   * "63." survives the keystroke that would otherwise be rounded away, and
   * an unusable value leaves the stored pair alone rather than writing a
   * guess. `positionSyncRef` holds the pair this component last wrote
   * itself, which is how the sync below tells a map click (adopt it) from
   * the echo of the user's own typing (leave the draft alone).
   */
  const canTypePosition = hasUsableCorners(mapCorners);
  const [positionDraft, setPositionDraft] = useState({ across: "", down: "" });
  const [positionError, setPositionError] = useState<string | null>(null);
  const positionSyncRef = useRef<string>("");

  useEffect(() => {
    const key = `${formData.lat}|${formData.lng}`;
    if (key === positionSyncRef.current) return;
    positionSyncRef.current = key;
    if (!mapCorners || !canTypePosition) return;

    const lat = parseFloat(formData.lat);
    const lng = parseFloat(formData.lng);
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      setPositionDraft({ across: "", down: "" });
      return;
    }
    const percent = toPercentPosition(lat, lng, mapCorners);
    setPositionDraft({
      across: formatPercent(percent.across),
      down: formatPercent(percent.down),
    });
  }, [formData.lat, formData.lng, mapCorners, canTypePosition]);

  const handlePositionFieldChange = useCallback(
    (axis: "across" | "down", value: string) => {
      setPositionError(null);
      const next = { ...positionDraft, [axis]: value };
      setPositionDraft(next);
      if (!mapCorners || !canTypePosition) return;

      const across = parsePercentInput(next.across);
      const down = parsePercentInput(next.down);
      // One usable half is not a position: the stored pair keeps its old
      // value until both fields read as a number inside the image, and
      // `handleSave` is what refuses the incomplete state.
      if (across === null || down === null) return;

      const { lat, lng } = fromPercentPosition({ across, down }, mapCorners);
      const latStr = lat.toFixed(6);
      const lngStr = lng.toFixed(6);
      positionSyncRef.current = `${latStr}|${lngStr}`;
      setFormData((prev) => ({ ...prev, lat: latStr, lng: lngStr }));
    },
    [positionDraft, mapCorners, canTypePosition]
  );

  // TD-149: the map's view of the same value. Reads the stored pair, not
  // the draft, so a half-typed field leaves the marker where the last usable
  // position put it — the same rule the pair itself follows above.
  const isFormOpen = isOpen && (viewMode === "add" || viewMode === "edit");
  useEffect(() => {
    if (!onFormPositionChange) return;
    const lat = parseFloat(formData.lat);
    const lng = parseFloat(formData.lng);
    const holdsPoint =
      isFormOpen &&
      pendingFootprint === null &&
      !Number.isNaN(lat) &&
      !Number.isNaN(lng);
    onFormPositionChange(holdsPoint ? { lat, lng } : null);
  }, [
    isFormOpen,
    pendingFootprint,
    formData.lat,
    formData.lng,
    onFormPositionChange,
  ]);

  // Update form coordinates when they change from parent
  // This is a legitimate use of setState in effect for prop synchronization
  useEffect(() => {
    if (initialLatStr && initialLngStr) {
      setFormData((prev) => ({
        ...prev,
        lat: initialLatStr,
        lng: initialLngStr,
      }));
    }
  }, [initialLatStr, initialLngStr]);

  // SPEC-026 — the same prop synchronization for a name handed over with the
  // point; `null` leaves whatever the DM already typed alone.
  useEffect(() => {
    if (initialTitle) {
      setFormData((prev) => ({ ...prev, title: initialTitle }));
    }
  }, [initialTitle]);

  // A rectangle just finished drawing (SPEC-009 T2) — seed the form for an
  // area rather than a point: default to the first navigable kind (an area
  // is never a landmark), and clear the fields a fresh draw shouldn't
  // inherit from whatever was in the form before.
  useEffect(() => {
    if (pendingFootprint) {
      setFormData((prev) => ({
        ...prev,
        kind: NAVIGABLE_PLACE_KINDS[0],
        title: "",
        description: "",
        mapFile: null,
        imageId: null,
      }));
    }
  }, [pendingFootprint]);

  // Filter POIs by category if specified
  const displayPOIs = filterCategory
    ? pois.filter((poi) => poi.category === filterCategory)
    : pois;

  const filterCategoryLabelKey = filterCategory
    ? POI_CATEGORIES.find((c) => c.id === filterCategory)?.labelKey
    : undefined;
  // TD-95 — was the hardcoded "My Places". The DM asked for a rename while
  // this was being fixed, not a literal re-translation: "Luoghi di
  // interesse" in Italian, matched here by "Places of Interest" rather than
  // a re-translated "My Places" — echoing the POI terminology (POICategory,
  // "poiCategories") already used throughout this panel.
  const categoryName = filterCategoryLabelKey
    ? t(filterCategoryLabelKey)
    : t("geography.poiPanel.title");

  /**
   * Handle add POI mode. Also drops any pending footprint (SPEC-009 T2):
   * this is the plain "Add" entry, not the draw-an-area one, so a rectangle
   * left over from a drawn-then-abandoned area must not silently attach
   * itself to whatever gets created here.
   */
  const handleAddMode = useCallback(() => {
    setViewMode("add");
    setEditingPOI(null);
    setFormData({
      kind: "poi",
      // Seeded like the point is: a name handed over with it (SPEC-026).
      title: initialTitle ?? "",
      description: "",
      lat: initialLatStr,
      lng: initialLngStr,
      category: filterCategory || "food-drink",
      mapFile: null,
      imageId: null,
    });
    onFootprintConsumed?.();
  }, [
    setViewMode,
    initialTitle,
    initialLatStr,
    initialLngStr,
    filterCategory,
    onFootprintConsumed,
  ]);

  /**
   * Handle edit POI mode. Editing is always `kind: "poi"` — `pois` (and so
   * the row this edits) never contains anything else (SPEC-004 M7,
   * `usePOIManager` only manages `kind: "poi"` children); the kind selector
   * below only renders in "add" mode for that reason.
   */
  const handleEditMode = useCallback(
    (poi: POI) => {
      setViewMode("edit");
      setEditingPOI(poi);
      setFormData({
        kind: "poi",
        title: poi.title,
        description: poi.description || "",
        lat: poi.lat.toFixed(6),
        lng: poi.lng.toFixed(6),
        category: poi.category,
        mapFile: null,
        imageId: null,
      });
    },
    [setViewMode]
  );

  // Seeds the edit form from outside (SPEC-016 T7) — the place popover's
  // "Modifica" hands this component a POI to edit rather than the DM
  // picking one from the (unreachable, TD-85) list row itself. Fires once
  // per distinct `editTarget` the caller hands over, not on every
  // `handleEditMode` identity change — the caller (`WorldMap`) is
  // responsible for clearing `editTarget` back to `null` once the panel
  // leaves edit mode, so re-editing the same landmark later still triggers
  // this (a `null` → POI transition, not a no-op re-render).
  useEffect(() => {
    if (editTarget) handleEditMode(editTarget);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentionally keyed on `editTarget` alone, not `handleEditMode`'s own identity
  }, [editTarget]);

  const resetFormAfterSave = useCallback(() => {
    setViewMode("list");
    setEditingPOI(null);
    setFormData({
      kind: "poi",
      title: "",
      description: "",
      lat: "",
      lng: "",
      category: "food-drink",
      mapFile: null,
      imageId: null,
    });
    onClearCoordinates?.();
    onFootprintConsumed?.();
  }, [setViewMode, onClearCoordinates, onFootprintConsumed]);

  /**
   * Handle save. `kind: "poi"` (the only kind an edit ever is) keeps the
   * original synchronous, optimistic path through `onAddPOI`/`onUpdatePOI`.
   * `region`/`plane`/`city`/`dungeon` creation goes through `onAddPlace`
   * instead (SPEC-004 M5) — a real server round-trip, so the button
   * disables while it's in flight rather than optimistically closing the
   * form.
   */
  const handleSave = useCallback(async () => {
    const title = formData.title.trim();

    if (!title) {
      toast.error(t("geography.poiPanel.errors.titleRequired"));
      return;
    }

    // SPEC-009 T2 — a pending footprint already fixes the position; the
    // coordinate fields are hidden for that flow and never populated, so
    // parsing them as typed input would always fail.
    let lat: number;
    let lng: number;
    if (pendingFootprint) {
      [lat, lng] = footprintCentre(pendingFootprint);
    } else {
      // SPEC-025 — the typed fields are judged, not the stored pair: an
      // unusable draft never reaches `formData`, so validating that would
      // silently save the position the field no longer shows.
      if (canTypePosition) {
        const acrossRaw = positionDraft.across.trim();
        const downRaw = positionDraft.down.trim();
        if (acrossRaw === "" && downRaw === "") {
          setPositionError("geography.poiPanel.errors.coordinatesRequired");
          toast.error(t("geography.poiPanel.errors.coordinatesRequired"));
          return;
        }
        if (acrossRaw === "" || downRaw === "") {
          setPositionError("geography.poiPanel.errors.positionIncomplete");
          toast.error(t("geography.poiPanel.errors.positionIncomplete"));
          return;
        }
        if (
          parsePercentInput(acrossRaw) === null ||
          parsePercentInput(downRaw) === null
        ) {
          setPositionError("geography.poiPanel.errors.positionOutOfRange");
          toast.error(t("geography.poiPanel.errors.positionOutOfRange"));
          return;
        }
      }

      lat = parseFloat(formData.lat);
      lng = parseFloat(formData.lng);
      if (isNaN(lat) || isNaN(lng)) {
        toast.error(t("geography.poiPanel.errors.coordinatesRequired"));
        return;
      }
    }

    if (viewMode === "edit" && editingPOI) {
      onUpdatePOI(editingPOI.id, {
        title,
        description: formData.description.trim() || undefined,
        lat,
        lng,
        category: formData.category,
      });
      toast.success(t("geography.poiPanel.success.updated"));
      resetFormAfterSave();
      return;
    }

    const description = formData.description.trim() || undefined;

    if (formData.kind === "poi") {
      onAddPOI(title, lat, lng, formData.category, description);
      toast.success(t("geography.poiPanel.success.added"));
      resetFormAfterSave();
      return;
    }

    if (isNavigablePlaceKind(formData.kind)) {
      if (!formData.mapFile) {
        toast.error(t("geography.poiPanel.errors.mapImageRequired"));
        return;
      }

      setIsSavingPlace(true);
      try {
        const uploadBody = new FormData();
        uploadBody.set("file", formData.mapFile);
        const uploadResponse = await fetch("/api/maps/upload", {
          method: "POST",
          body: uploadBody,
        });
        if (!uploadResponse.ok) {
          toast.error(t("geography.poiPanel.errors.uploadFailed"));
          return;
        }
        const { id: mapImage } = (await uploadResponse.json()) as {
          id: string;
        };

        const result = await onAddPlace({
          kind: formData.kind,
          title,
          lat,
          lng,
          mapImage,
          ...(description !== undefined && { description }),
          ...(formData.imageId !== null && { imageId: formData.imageId }),
          ...(pendingFootprint && { footprint: pendingFootprint }),
        });
        if (!result.ok) {
          toast.error(
            result.error ?? t("geography.poiPanel.errors.saveFailed")
          );
          return;
        }
      } finally {
        setIsSavingPlace(false);
      }

      toast.success(t("geography.poiPanel.success.added"));
      resetFormAfterSave();
      return;
    }
  }, [
    formData,
    viewMode,
    editingPOI,
    pendingFootprint,
    canTypePosition,
    positionDraft,
    onAddPOI,
    onUpdatePOI,
    onAddPlace,
    resetFormAfterSave,
    t,
  ]);

  /**
   * Handle import file
   */
  const handleImportClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        onImport(file);
        // Reset input
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      }
    },
    [onImport]
  );

  /**
   * Handle delete POI with toast
   */
  const handleDeletePOI = useCallback(
    (id: string, title: string) => {
      onDeletePOI(id);
      toast.success(t("geography.poiPanel.success.deleted", { title }));
    },
    [onDeletePOI, t]
  );

  /**
   * Handle clear all with confirmation. The toast used to hand-build its own
   * English pluralisation (`place${n !== 1 ? "s" : ""}`) — next-intl's own
   * plural support (already used elsewhere in this catalogue, e.g.
   * `geography.unpositionedCount`) replaces it here (TD-95).
   *
   * The confirmation itself used to be a native `confirm()` (TD-123) — a
   * permanent, server-side deletion of every landmark on the map guarded by
   * a browser dialog that carries no translation, no styling and no test
   * hook. Replaced with the same `Modal` + Cancel/Confirm pattern
   * `RemovePlaceDialog` and `MapUploadControl`'s replace-confirmation use.
   */
  const [isClearAllConfirmOpen, setIsClearAllConfirmOpen] = useState(false);

  const handleClearAll = useCallback(() => {
    setIsClearAllConfirmOpen(true);
  }, []);

  const handleConfirmClearAll = useCallback(() => {
    setIsClearAllConfirmOpen(false);
    onClearAll();
    toast.success(t("geography.poiPanel.clearedToast", { count: pois.length }));
  }, [pois.length, onClearAll, t]);

  /**
   * Handle location selection mode toggle
   */
  const handleToggleLocationSelection = useCallback(() => {
    onRequestLocation?.();
  }, [onRequestLocation]);

  /**
   * Handle clear coordinates
   */
  const handleClearCoordinates = useCallback(() => {
    setFormData((prev) => ({ ...prev, lat: "", lng: "" }));
    setPositionDraft({ across: "", down: "" });
    setPositionError(null);
    if (!isSelectingLocationProp) {
      onRequestLocation?.();
    }
  }, [isSelectingLocationProp, onRequestLocation]);

  /**
   * Render content based on view mode
   */
  const renderContent = () => {
    // Form view (Add/Edit)
    if (viewMode === "add" || viewMode === "edit") {
      return (
        <div className="flex-1 overflow-y-auto bg-surface-raised scrollbar-thin px-6 py-4">
          {/* Kind Selection — add mode only. Editing is always kind: "poi"
              (see handleEditMode), so changing kind mid-edit has no meaning. */}
          {viewMode === "add" && (
            <div className="mb-6">
              <label
                htmlFor="poi-panel-kind"
                className="block text-sm font-medium text-ink mb-2"
              >
                {t("geography.poiPanel.fields.kind")}
              </label>
              <select
                id="poi-panel-kind"
                value={formData.kind}
                onChange={(e) => {
                  const kind = e.target.value as PlaceKind;
                  setFormData((prev) => ({
                    ...prev,
                    kind,
                    mapFile: null,
                  }));
                }}
                className="w-full px-3 py-2 border border-rule-strong rounded-lg bg-surface-raised text-ink text-sm"
              >
                {/* SPEC-009 T2 — a drawn area is always a navigable kind
                    (rule 1: a rectangle always means a map); a landmark
                    point isn't one of the options in that flow. */}
                {(pendingFootprint ? NAVIGABLE_PLACE_KINDS : PLACE_KINDS).map(
                  (kind) => (
                    <option key={kind} value={kind}>
                      {t(`geography.placeKinds.${kind}`)}
                    </option>
                  )
                )}
              </select>
            </div>
          )}

          {/* Coordinates Section — SPEC-025: typed as a percentage of the
              map image, stored as the raw pair the map works in. */}
          <div className="mb-6">
            <span className="block text-sm font-medium text-ink mb-2">
              {t("geography.poiPanel.fields.coordinates")}
            </span>
            {pendingFootprint ? (
              // SPEC-009 T2 — the footprint already fixes the position;
              // there is nothing to pick or type, just the derived centre
              // for confirmation.
              <div className="px-3 py-2 border border-rule rounded-lg bg-surface-alt text-sm font-mono text-ink-muted">
                {formatDecimalDegrees(footprintCentre(pendingFootprint), 4)}
              </div>
            ) : (
              <div className="space-y-2">
                {canTypePosition ? (
                  <div className="flex gap-2">
                    <div className="flex-1 grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="poi-position-across"
                          className="block text-sm text-ink-muted mb-1"
                        >
                          {t("geography.poiPanel.fields.positionAcross")}
                        </label>
                        <input
                          id="poi-position-across"
                          type="text"
                          inputMode="decimal"
                          value={positionDraft.across}
                          onChange={(e) =>
                            handlePositionFieldChange("across", e.target.value)
                          }
                          aria-describedby={
                            positionError ? "poi-position-error" : undefined
                          }
                          aria-invalid={positionError ? true : undefined}
                          className="w-full px-3 py-2 border border-rule-strong rounded-lg bg-surface-raised text-ink text-sm"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="poi-position-down"
                          className="block text-sm text-ink-muted mb-1"
                        >
                          {t("geography.poiPanel.fields.positionDown")}
                        </label>
                        <input
                          id="poi-position-down"
                          type="text"
                          inputMode="decimal"
                          value={positionDraft.down}
                          onChange={(e) =>
                            handlePositionFieldChange("down", e.target.value)
                          }
                          aria-describedby={
                            positionError ? "poi-position-error" : undefined
                          }
                          aria-invalid={positionError ? true : undefined}
                          className="w-full px-3 py-2 border border-rule-strong rounded-lg bg-surface-raised text-ink text-sm"
                        />
                      </div>
                    </div>
                    {formData.lat && formData.lng && (
                      <button
                        onClick={handleClearCoordinates}
                        className="self-end p-2 mb-1 rounded-lg hover:bg-surface-alt transition-colors"
                        title={t("geography.poiPanel.clearCoordinates")}
                        aria-label={t("geography.poiPanel.clearCoordinates")}
                      >
                        <XCircle className="h-5 w-5 text-ink-muted" />
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    {/* No image, so no percentage to compute against: the
                        raw pair stays editable, which is all this panel
                        offered before SPEC-025. */}
                    {formData.lat &&
                      formData.lng &&
                      !isSelectingLocationProp && (
                        <div className="flex gap-2">
                          <div className="flex-1 grid grid-cols-2 gap-3">
                            <input
                              type="text"
                              value={formData.lat}
                              onChange={(e) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  lat: e.target.value,
                                }))
                              }
                              placeholder={t(
                                "geography.poiPanel.placeholders.latitude"
                              )}
                              aria-label={t(
                                "geography.poiPanel.placeholders.latitude"
                              )}
                              className="px-3 py-2 border border-rule-strong rounded-lg bg-surface-raised text-ink text-sm"
                            />
                            <input
                              type="text"
                              value={formData.lng}
                              onChange={(e) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  lng: e.target.value,
                                }))
                              }
                              placeholder={t(
                                "geography.poiPanel.placeholders.longitude"
                              )}
                              aria-label={t(
                                "geography.poiPanel.placeholders.longitude"
                              )}
                              className="px-3 py-2 border border-rule-strong rounded-lg bg-surface-raised text-ink text-sm"
                            />
                          </div>
                          <button
                            onClick={handleClearCoordinates}
                            className="p-2 rounded-lg hover:bg-surface-alt transition-colors"
                            title={t("geography.poiPanel.clearCoordinates")}
                            aria-label={t(
                              "geography.poiPanel.clearCoordinates"
                            )}
                          >
                            <XCircle className="h-5 w-5 text-ink-muted" />
                          </button>
                        </div>
                      )}
                    <p className="text-sm text-ink-muted">
                      {t("geography.poiPanel.position.unavailable")}
                    </p>
                  </>
                )}

                {positionError && (
                  <p
                    id="poi-position-error"
                    role="alert"
                    className="text-sm text-danger"
                  >
                    {t(positionError)}
                  </p>
                )}

                <button
                  onClick={handleToggleLocationSelection}
                  className={`w-full px-4 py-3 border-2 border-dashed rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                    isSelectingLocationProp
                      ? "border-accent bg-surface-alt text-accent shadow-sm"
                      : "border-rule-strong bg-surface-raised text-ink-muted hover:border-accent hover:bg-surface-alt"
                  }`}
                >
                  <MapPin
                    className={`h-4 w-4 ${
                      isSelectingLocationProp ? "animate-pulse" : ""
                    }`}
                  />
                  {isSelectingLocationProp
                    ? t("geography.poiPanel.selectLocation.active")
                    : t("geography.poiPanel.selectLocation.prompt")}
                </button>
                {isSelectingLocationProp && cursorLat && cursorLng && (
                  <div className="px-3 py-2 bg-surface-alt border border-rule rounded-lg">
                    <div className="text-sm text-accent font-mono">
                      {cursorLat.toFixed(6)}, {cursorLng.toFixed(6)}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Category Selection — kind: "poi" only */}
          {formData.kind === "poi" && (
            <div className="mb-6">
              <label
                htmlFor="poi-panel-category"
                className="block text-sm font-medium text-ink mb-2"
              >
                {t("geography.poiPanel.fields.category")}
              </label>
              <select
                id="poi-panel-category"
                value={formData.category}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    category: e.target.value as POICategory,
                  }))
                }
                className="w-full px-3 py-2 border border-rule-strong rounded-lg bg-surface-raised text-ink text-sm"
              >
                {POI_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.icon} {t(cat.labelKey)}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Map Image — navigable kinds only (region, plane, city, dungeon) */}
          {isNavigablePlaceKind(formData.kind) && (
            <div className="mb-6">
              {/* Associated by id, so the map-image upload has its own
                  accessible name beside the place's picture field
                  (SPEC-020 T3) — two image file inputs now share this form. */}
              <label
                htmlFor="poi-panel-map-image"
                className="block text-sm font-medium text-ink mb-2"
              >
                {t("geography.poiPanel.fields.mapImage")}
              </label>
              <input
                id="poi-panel-map-image"
                type="file"
                accept={ALLOWED_IMAGE_CONTENT_TYPES.join(",")}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    mapFile: e.target.files?.[0] ?? null,
                  }))
                }
                className="block w-full text-sm text-ink"
              />
            </div>
          )}

          {/* Picture — navigable kinds only (SPEC-020 T3): the same control
              and `imageMeta` declaration as every metadata-driven form. */}
          {isNavigablePlaceKind(formData.kind) && (
            <div className="mb-6">
              <ImageInput
                label={t(zoneMeta[ZoneMetaField.imageId].labelKey)}
                value={formData.imageId}
                onChange={(value) =>
                  setFormData((prev) => ({
                    ...prev,
                    imageId: typeof value === "number" ? value : null,
                  }))
                }
              />
            </div>
          )}

          {/* Title Input */}
          <div className="mb-6">
            <label
              htmlFor="poi-panel-title"
              className="block text-sm font-medium text-ink mb-2"
            >
              {t("geography.poiPanel.fields.title")}
            </label>
            <input
              id="poi-panel-title"
              type="text"
              value={formData.title}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder={t("geography.poiPanel.placeholders.placeName")}
              className="w-full px-3 py-2 border border-rule-strong rounded-lg bg-surface-raised text-ink text-sm"
            />
          </div>

          {/* Description Input */}
          {/* Formatted text (SPEC-019 T5), validated by `zoneMeta`'s
              description validator through `poiSchema`. The stored value's
              links resolve so one to a deleted record opens unlinked. */}
          <div className="mb-6">
            <ClientResolvedRecordLinks values={[editingPOI?.description]}>
              <RichTextInput
                label={t("geography.poiPanel.fields.description")}
                value={formData.description}
                onChange={(value) =>
                  setFormData((prev) => ({
                    ...prev,
                    description: String(value),
                  }))
                }
                placeholder={t("geography.poiPanel.placeholders.description")}
              />
            </ClientResolvedRecordLinks>
          </div>
        </div>
      );
    }

    // List view
    return (
      <>
        {/* Action Buttons */}
        <div className="px-6 py-4 border-b">
          <div className="grid grid-cols-4 gap-2">
            <button
              onClick={handleAddMode}
              className="flex flex-col items-center gap-1.5 p-2 rounded-lg bg-surface-alt hover:bg-surface-sunken transition-colors"
            >
              <Plus className="h-5 w-5 text-accent" />
              <span className="text-sm font-medium text-ink leading-tight">
                {t("geography.poiPanel.addButton")}
              </span>
            </button>
            <button
              onClick={handleImportClick}
              className="flex flex-col items-center gap-1.5 p-2 rounded-lg bg-surface-alt hover:bg-surface-sunken transition-colors"
            >
              <Upload className="h-5 w-5 text-ink-muted" />
              <span className="text-sm font-medium text-ink leading-tight">
                {t("geography.poiPanel.importButton")}
              </span>
            </button>
            <button
              onClick={onExport}
              disabled={pois.length === 0}
              className="flex flex-col items-center gap-1.5 p-2 rounded-lg bg-surface-alt hover:bg-surface-sunken transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download className="h-5 w-5 text-ink-muted" />
              <span className="text-sm font-medium text-ink leading-tight">
                {t("geography.poiPanel.exportButton")}
              </span>
            </button>
            <button
              onClick={handleClearAll}
              disabled={pois.length === 0}
              className="flex flex-col items-center gap-1.5 p-2 rounded-lg bg-danger/10 hover:bg-danger/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Trash2 className="h-5 w-5 text-danger" />
              <span className="text-sm font-medium text-ink leading-tight">
                {t("geography.poiPanel.clear")}
              </span>
            </button>
          </div>
        </div>

        {/* POI List */}
        <div className="flex-1 overflow-y-auto bg-surface-raised scrollbar-thin">
          {displayPOIs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
              <MapPin className="h-12 w-12 text-rule-strong mb-3" />
              <p className="text-sm text-ink-muted mb-1">
                {t("geography.poiPanel.emptyState.title")}
              </p>
              <p className="text-sm text-ink-muted">
                {t("geography.poiPanel.emptyState.subtitle")}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-rule">
              {displayPOIs.map((poi) => (
                <POIListItem
                  key={poi.id}
                  poi={poi}
                  onEdit={() => handleEditMode(poi)}
                  onDelete={() => handleDeletePOI(poi.id, poi.title)}
                  onFlyTo={() => onFlyTo(poi)}
                />
              ))}
            </div>
          )}
        </div>
      </>
    );
  };

  const content = (
    <div className="flex flex-col h-full">
      {/* Header Image - Hidden on mobile */}
      {!isMobile && (
        <div className="relative h-48 w-full overflow-hidden bg-ink">
          <Image
            src="/leaflet/images/poi-bg.png"
            alt="POI Background"
            fill
            sizes="(max-width: 768px) 100vw, 384px"
            className="object-cover"
            priority
            onError={(e) => {
              // Fallback to gradient if image not found
              e.currentTarget.style.display = "none";
            }}
          />
          <div className="absolute inset-0 bg-ink/60 z-10" />

          {/* Title overlay */}
          <div className="absolute bottom-4 left-6 right-6 z-20">
            <h2 className="font-display text-3xl font-bold text-surface-raised">
              {categoryName}
            </h2>
            <p className="text-sm text-surface-raised mt-1">
              {t("geography.poiPanel.placeCount", {
                count: displayPOIs.length,
              })}
            </p>
          </div>
        </div>
      )}

      {/* Mobile Header / Top Bar */}
      {isMobile && viewMode === "list" && (
        <div className="px-6 py-4 border-b">
          <h2 className="text-2xl font-semibold text-ink">{categoryName}</h2>
          <p className="text-sm text-ink-muted mt-1">
            {t("geography.poiPanel.placeCount", { count: displayPOIs.length })}
          </p>
        </div>
      )}

      {/* Top Bar (for add/edit mode) */}
      {(viewMode === "add" || viewMode === "edit") && (
        <div className="flex items-center justify-between px-6 py-3 border-b bg-surface-raised">
          <button
            onClick={() => {
              setViewMode("list");
              onFootprintConsumed?.();
            }}
            className="flex items-center gap-2 text-ink-muted hover:text-ink transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
            <span className="text-sm font-medium">
              {t("geography.poiPanel.back")}
            </span>
          </button>
          <h3 className="text-lg font-semibold text-ink">
            {viewMode === "edit"
              ? t("geography.poiPanel.form.editTitle")
              : t("geography.poiPanel.form.addTitle")}
          </h3>
          <button
            onClick={() => void handleSave()}
            disabled={isSavingPlace}
            className="flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent-strong text-on-accent rounded-lg transition-colors text-sm font-medium disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {isSavingPlace
              ? t("geography.poiPanel.save.saving")
              : viewMode === "edit"
                ? t("geography.poiPanel.save.update")
                : t("geography.poiPanel.save.save")}
          </button>
        </div>
      )}

      {/* Content */}
      {renderContent()}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.geojson"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Clear-all confirmation (TD-123) — replaces the native confirm() */}
      {isClearAllConfirmOpen && (
        <Dialog
          title={t("geography.poiPanel.clearAllConfirm.title", {
            count: pois.length,
          })}
          description={t("geography.poiPanel.clearAllConfirm.description")}
          size="sm"
          onClose={() => setIsClearAllConfirmOpen(false)}
        >
          <div className="flex justify-end gap-2">
            <Button
              variant="neutral"
              onClick={() => setIsClearAllConfirmOpen(false)}
            >
              {t("geography.poiPanel.clearAllConfirm.cancel")}
            </Button>
            <Button variant="danger" onClick={handleConfirmClearAll}>
              {t("geography.poiPanel.clearAllConfirm.confirm")}
            </Button>
          </div>
        </Dialog>
      )}
    </div>
  );

  // Mobile: Use Drawer
  if (isMobile) {
    return (
      <Drawer.Root
        open={isOpen}
        onOpenChange={(open) => {
          if (!open) {
            onClose();
          }
        }}
        snapPoints={snapPoints}
        activeSnapPoint={snap}
        setActiveSnapPoint={setSnap}
        modal={false}
        noBodyStyles
      >
        <Drawer.Portal>
          <Drawer.Content
            className="fixed flex flex-col bg-surface-raised rounded-t-[10px] bottom-0 left-0 right-0 h-full max-h-[97%] !z-[1100] shadow-[0_-10px_40px_rgba(0,0,0,0.2)]"
            aria-describedby={undefined}
          >
            <div className="mx-auto mt-4 h-2 w-[100px] rounded-full bg-rule" />
            <div className="flex-1 overflow-hidden">
              <Drawer.Title className="sr-only">{categoryName}</Drawer.Title>
              {content}
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    );
  }

  // Desktop: Side Panel
  return (
    <div
      className={`absolute top-0 left-0 h-full w-96 bg-surface-raised shadow-2xl z-[1000] transform transition-transform duration-300 ${
        isOpen ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      {/* Close Button */}
      <button
        onClick={() => {
          onClose();
        }}
        className="absolute top-4 right-4 z-20 p-2 rounded-full bg-surface-raised/90 hover:bg-surface-raised border border-rule transition-colors"
        aria-label={t("geography.poiPanel.close")}
      >
        <X className="h-5 w-5 text-ink" />
      </button>

      {content}
    </div>
  );
});

MapPOIPanel.displayName = "MapPOIPanel";
