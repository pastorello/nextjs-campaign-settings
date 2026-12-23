"use client";

import { useId, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";

import MetaValue from "@/app/lib/definitions/types/MetaValue";
import type FieldErrorKey from "@/app/lib/definitions/types/FieldErrorKey";
import { recordImageByIdUrl } from "@/app/lib/utils/images/recordImageUrls";
import FileDropZone from "@/app/components/forms/FileDropZone";
import { Button } from "@/app/components/buttons/Button";
import { localImageRefusal, uploadRecordImage } from "./uploadRecordImage";

interface ImageInputProps {
  /**
   * A `recordImage` id, or `null`/absent for none. `MetaValue` because the
   * control registry hands every control the same shape (TD-08 step 4); a
   * table-backed or image field's `null` reaches it all the same.
   */
  value: MetaValue | null;
  onChange: (value: MetaValue) => void;
  label?: string;
  id?: string;
  /** This field's own validation message; an upload refusal shows first. */
  error?: string | undefined;
}

/**
 * The image field (SPEC-020 T3, `ControlType.Image`): pick or drop a file,
 * see its thumbnail, replace it, remove it. A file uploads as soon as it is
 * chosen and its id becomes the field's value; a refusal shows under the
 * control and keeps the previous image (SPEC-020 §5). "Remove" sets `null`,
 * and nothing is deleted until the record is saved.
 */
export default function ImageInput({
  value,
  onChange,
  label,
  id,
  error: fieldError,
}: ImageInputProps) {
  const t = useTranslations();
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<FieldErrorKey | null>(null);

  const imageId = typeof value === "number" && value > 0 ? value : null;

  async function upload(file: File) {
    const refusal = localImageRefusal(file);
    setError(refusal);
    if (refusal !== null) return;
    setIsUploading(true);
    try {
      const result = await uploadRecordImage(file);
      if (result.ok) onChange(result.id);
      else setError(result.error);
    } catch (uploadError) {
      console.error("Failed to upload an image:", uploadError);
      setError("imageStoreFailed");
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <FileDropZone
      id={inputId}
      label={label}
      testId="image-drop-zone"
      isBusy={isUploading}
      onFile={(file) => void upload(file)}
      buttonLabel={
        imageId === null
          ? t("common.fields.image.upload")
          : t("common.fields.image.replace")
      }
      preview={
        imageId !== null && (
          <Image
            src={recordImageByIdUrl(imageId)}
            alt={t("common.fields.image.previewAlt")}
            width={96}
            height={96}
            unoptimized
            className="size-24 shrink-0 rounded-md object-cover"
          />
        )
      }
      actions={
        imageId !== null && (
          <Button
            onClick={() => {
              setError(null);
              onChange(null as unknown as MetaValue);
            }}
            variant="secondary"
            disabled={isUploading}
          >
            {t("common.fields.image.remove")}
          </Button>
        )
      }
      hint={
        isUploading
          ? t("common.fields.image.uploading")
          : t("common.fields.image.dropHint")
      }
      error={error === null ? fieldError : t(`common.fieldErrors.${error}`)}
    />
  );
}
