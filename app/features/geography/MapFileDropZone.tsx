"use client";

import { useTranslations } from "next-intl";

import FileDropZone from "@/app/components/forms/FileDropZone";

interface MapFileDropZoneProps {
  label: string;
  /** The chosen map image, kept by the form until its own submit. */
  file: File | null;
  onFile: (file: File) => void;
}

/** The kit's drop zone with the copy for picking a map image. */
export default function MapFileDropZone({
  label,
  file,
  onFile,
}: MapFileDropZoneProps) {
  const t = useTranslations("common.fields.image");

  return (
    <FileDropZone
      label={label}
      onFile={onFile}
      buttonLabel={t("upload")}
      hint={t("dropHint")}
      fileName={file?.name}
    />
  );
}
