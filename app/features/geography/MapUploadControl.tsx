"use client";

import { FormActions } from "@/app/components/forms/FormActions";
import { useState } from "react";
import { useTranslations } from "next-intl";

import { notifyError, notifySuccess } from "@/app/lib/notifications/notify";
import { Dialog } from "@/app/components/overlays/Dialog";
import FileDropZone from "@/app/components/forms/FileDropZone";
import { Button } from "@/app/components/buttons/Button";
import { uploadPlaceMap } from "./uploadPlaceMap";

interface MapUploadControlProps {
  placeId: number;
  /** Whether the place currently being viewed already has a map. */
  hasMap: boolean;
  /** Opened from `MapOptionsButton`'s menu. */
  isOpen: boolean;
  onClose: () => void;
  onMapChanged: (mapImage: string) => void;
}

/** Replacing a map moves every child relative to the terrain: ask first. */
function ConfirmReplaceDialog({
  isPending,
  onCancel,
  onConfirm,
}: {
  isPending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const t = useTranslations("geography.mapUpload");
  return (
    <Dialog
      title={t("confirmReplaceTitle")}
      description={t("confirmReplaceDescription")}
      size="sm"
      onClose={onCancel}
    >
      <FormActions
        submitLabel={t("confirmReplaceConfirm")}
        cancelLabel={t("confirmReplaceCancel")}
        onCancel={onCancel}
        onSubmit={onConfirm}
        isPending={isPending}
        isDestructive
      />
    </Dialog>
  );
}

/**
 * Gives the place currently being viewed a map, or replaces the one it has
 * (SPEC-007 T1) — reachable via `MapOptionsButton`'s menu, since a mapless
 * place is otherwise only reachable by clicking through to it (SPEC-007's
 * grey/"❔" marker in `useNavigableChildren`).
 *
 * Replacing an existing map goes through a confirmation first: children keep
 * their `lat`/`lng`, but those are stored against the map's bounds, not the
 * image, so a differently-framed replacement silently moves every child
 * relative to the terrain (SPEC-007 §5, §9 risks).
 */
export default function MapUploadControl({
  placeId,
  hasMap,
  isOpen,
  onClose,
  onMapChanged,
}: MapUploadControlProps) {
  const t = useTranslations("geography.mapUpload");
  const [file, setFile] = useState<File | null>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const reset = () => {
    setFile(null);
    setIsConfirmOpen(false);
    onClose();
  };

  const submit = async () => {
    if (!file) return;
    setIsSubmitting(true);
    try {
      const result = await uploadPlaceMap(placeId, file);
      if (!result.ok) {
        notifyError(t(`errors.${result.error}`));
        return;
      }
      notifySuccess(t("success"));
      onMapChanged(result.mapImage);
      reset();
    } catch (error) {
      console.error("Failed to upload the place's map:", error);
      notifyError(t("errors.uploadFailed"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitClick = () => {
    if (!file) return;
    if (hasMap) {
      setIsConfirmOpen(true);
      return;
    }
    void submit();
  };

  return (
    <>
      {isOpen && (
        <Dialog
          // No `title` here on purpose: the drop zone's label below already
          // gives the file input its own accessible name, and the same name
          // on the dialog too makes `getByLabelText`-style lookups ambiguous.
          title=""
          size="sm"
          onClose={reset}
        >
          <div className="flex flex-col gap-2">
            <FileDropZone
              label={hasMap ? t("replaceLabel") : t("uploadLabel")}
              onFile={setFile}
              fileName={file?.name}
            />
            <Button
              onClick={handleSubmitClick}
              variant={hasMap ? "secondary" : "primary"}
              isPending={isSubmitting}
            >
              {hasMap ? t("replaceSubmit") : t("uploadSubmit")}
            </Button>
          </div>
        </Dialog>
      )}

      {isConfirmOpen && (
        <ConfirmReplaceDialog
          isPending={isSubmitting}
          onCancel={() => setIsConfirmOpen(false)}
          onConfirm={() => {
            setIsConfirmOpen(false);
            void submit();
          }}
        />
      )}
    </>
  );
}
