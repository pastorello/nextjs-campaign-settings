"use client";

import { type ReactNode, useId, useRef } from "react";
import { useTranslations } from "next-intl";

import { ALLOWED_IMAGE_CONTENT_TYPES } from "@/app/lib/storage/imageUploadRules";
import isValidString from "@/app/lib/utils/validators/isValidString";
import { Button } from "@/app/components/buttons/Button";
import useFileDrop from "./useFileDrop";

interface FileDropZoneProps {
  /** Called with the file chosen through the button or dropped on the zone. */
  onFile: (file: File) => void;
  label?: string | undefined;
  /** The file input's id; the visible label points at it. */
  id?: string | undefined;
  /** A file is on its way somewhere: the button spins, drops are ignored. */
  isBusy?: boolean | undefined;
  /** The pick button's text; "Scegli un'immagine" when absent. */
  buttonLabel?: string | undefined;
  /** Buttons drawn after the pick button — an image field's "Rimuovi". */
  actions?: ReactNode;
  /** Drawn before the buttons — an image field's thumbnail. */
  preview?: ReactNode;
  /** The chosen file's name, for a form that keeps it until its own submit. */
  fileName?: string | null | undefined;
  /** Replaces the catalogue's "oppure trascinala qui…" hint. */
  hint?: string | undefined;
  /** An already-translated refusal, shown under the hint. */
  error?: string | null | undefined;
  testId?: string | undefined;
  /** The picker's file types; the accepted image types when absent. */
  accept?: string | undefined;
}

/**
 * The one upload control (SPEC-038 T2): a dashed zone that takes a dropped
 * image or opens the file picker from its button, so no page shows the
 * browser's own file input ("Choose File — No file chosen"). The input is
 * still there, visually hidden, so its label names it and a test can set
 * its files.
 *
 * It only hands the file over. What happens next is the caller's: the image
 * field uploads at once (`ImageInput`); the world form and the map upload
 * keep it until their own submit and pass its name back as `fileName`.
 */
export default function FileDropZone({
  onFile,
  label,
  id,
  isBusy = false,
  buttonLabel,
  actions,
  preview,
  fileName,
  hint,
  error,
  testId = "file-drop-zone",
  accept = ALLOWED_IMAGE_CONTENT_TYPES.join(","),
}: FileDropZoneProps) {
  const t = useTranslations("common.fields.image");
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const hasError = isValidString(error);
  const fileInput = useRef<HTMLInputElement>(null);
  const { isDragOver, dropHandlers } = useFileDrop(onFile, isBusy);

  return (
    <div className="w-full">
      {isValidString(label) && (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-sm font-semibold text-ink"
        >
          {label}
        </label>
      )}
      <div
        role="group"
        data-testid={testId}
        {...dropHandlers}
        className={`flex items-center gap-3 rounded-md border border-dashed p-3 ${
          isDragOver ? "border-accent bg-surface-alt" : "border-rule-strong"
        }`}
      >
        {preview}
        <div className="flex min-w-0 flex-col gap-2">
          <input
            ref={fileInput}
            id={inputId}
            type="file"
            accept={accept}
            className="sr-only"
            aria-describedby={hasError ? `${hintId} ${errorId}` : hintId}
            aria-invalid={hasError ? true : undefined}
            onChange={(event) => {
              const file = event.target.files?.[0];
              // Cleared so choosing the same file again still fires.
              event.target.value = "";
              if (file) onFile(file);
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => fileInput.current?.click()}
              variant="secondary"
              isPending={isBusy}
            >
              {buttonLabel ?? t("upload")}
            </Button>
            {actions}
          </div>
          <FileDropZoneNotes
            fileName={fileName}
            fileNameTestId={`${testId}-file-name`}
            hint={hint ?? t("dropHint")}
            hintId={hintId}
            error={hasError ? error : null}
            errorId={errorId}
          />
        </div>
      </div>
    </div>
  );
}

function FileDropZoneNotes({
  fileName,
  fileNameTestId,
  hint,
  hintId,
  error,
  errorId,
}: {
  fileName: string | null | undefined;
  fileNameTestId: string;
  hint: string;
  hintId: string;
  error: string | null | undefined;
  errorId: string;
}) {
  return (
    <>
      {isValidString(fileName) && (
        <p className="truncate text-sm text-ink" data-testid={fileNameTestId}>
          {fileName}
        </p>
      )}
      <p id={hintId} className="text-sm text-ink-muted">
        {hint}
      </p>
      {isValidString(error) && (
        <p id={errorId} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </>
  );
}
