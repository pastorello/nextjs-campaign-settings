"use client";

import { useTranslations } from "next-intl";

import { Button } from "@/app/components/buttons/Button";

interface ZoneAreaControlsProps {
  /** Only an area (SPEC-009) has an outline to edit or redraw. */
  hasFootprint: boolean;
  isSaving: boolean;
  onEditOutline: () => void;
  onRedraw: () => void;
}

/**
 * The area half of the place edit panel. A point-placed place has no
 * outline, and drawing a first one would be an unspecified conversion, so
 * the buttons stay disabled and say why rather than vanishing.
 */
export default function ZoneAreaControls({
  hasFootprint,
  isSaving,
  onEditOutline,
  onRedraw,
}: ZoneAreaControlsProps) {
  const t = useTranslations("geography.zoneEdit");
  const isDisabled = !hasFootprint || isSaving;
  return (
    <div className="flex flex-col gap-1 border-t border-rule pt-3">
      <span className="text-sm font-bold uppercase text-ink">
        {t("area.label")}
      </span>
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={onEditOutline}
          variant="secondary"
          disabled={isDisabled}
        >
          {t("area.edit")}
        </Button>
        <Button onClick={onRedraw} variant="secondary" disabled={isDisabled}>
          {t("area.redraw")}
        </Button>
      </div>
      {hasFootprint ? (
        <>
          <p className="text-sm text-ink-muted">{t("area.editHint")}</p>
          <p className="text-sm text-ink-muted">{t("area.redrawHint")}</p>
        </>
      ) : (
        <p className="text-sm text-ink-muted">{t("area.noArea")}</p>
      )}
    </div>
  );
}
