"use client";

import { lazy, Suspense, useId, useState } from "react";
import { EditorContent } from "@tiptap/react";

import MetaValue from "@/app/lib/definitions/types/MetaValue";
import isValidString from "@/app/lib/utils/validators/isValidString";

import RichTextToolbar from "./richText/RichTextToolbar";
import type { RecordLinkAttributes } from "./richText/recordLinkMark";
import editorAttributes from "./richText/editorAttributes";
import { useRichTextEditor } from "./richText/useRichTextEditor";

/**
 * Loaded on first open: the picker pulls in the search Server Action (and,
 * under Vitest, the auth module behind it), which every form that merely
 * renders this input has no reason to load.
 */
const RecordLinkPicker = lazy(() => import("./richText/RecordLinkPicker"));

interface RichTextInputProps {
  // See TextInput: every control takes MetaValue and narrows it itself.
  value: MetaValue;
  label: string;
  onChange: (value: MetaValue) => void;
  placeholder?: string;
  /** See `PageMeta.tall` (TD-120) — a taller box for long-form content. */
  isTall?: boolean;
  /** The label's id stem; the registry passes the field's key. */
  id?: string | undefined;
  /** This field's own validation message, announced with the editor. */
  error?: string | undefined;
}

/**
 * The formatted-text control (SPEC-019 T3, ADR-0016): a Tiptap editor with a
 * toolbar, a drop-in for `TextareaInput` (same props, same `onChange(string)`
 * contract), so it works in `EntityForm` and the ADR-0011 bespoke editors
 * alike. The link button opens `RecordLinkPicker` on the current selection
 * (T4); the editor's syncing lives in `useRichTextEditor`.
 */
const RichTextInput = ({
  value,
  label,
  onChange,
  placeholder,
  isTall,
  id,
  error,
}: RichTextInputProps) => {
  const generatedId = useId();
  const labelId = id ?? generatedId;
  const errorId = `${labelId}-error`;
  const attributes = editorAttributes({
    labelId: isValidString(label) ? labelId : undefined,
    errorId: isValidString(error) ? errorId : undefined,
    isTall: isTall === true,
  });
  const [linkPickerOpen, setLinkPickerOpen] = useState(false);
  const editor = useRichTextEditor({
    value: typeof value === "string" ? value : "",
    onChange,
    placeholder: isValidString(placeholder) ? placeholder : "",
    attributes,
  });

  // The editor keeps its selection while the dialog has focus, so the link
  // lands on the text that was selected when the button was pressed.
  const linkSelection = (link: RecordLinkAttributes) => {
    setLinkPickerOpen(false);
    editor?.chain().focus().setRecordLink(link).run();
  };

  return (
    <div className="w-full">
      {isValidString(label) && (
        <div id={labelId} className="mb-1.5 text-sm font-semibold text-ink">
          {label}
        </div>
      )}
      <div className="rounded-md border border-rule-strong bg-surface-raised has-aria-invalid:border-danger text-ink focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-focus">
        {editor !== null && (
          <RichTextToolbar
            editor={editor}
            onRequestLink={() => setLinkPickerOpen(true)}
          />
        )}
        <EditorContent editor={editor} />
      </div>
      {isValidString(error) && (
        <p id={errorId} className="mt-1 text-sm text-danger">
          {error}
        </p>
      )}
      {/* Mounted only while open: it reads the route's game system, and
          nothing about it is worth keeping between openings. */}
      {linkPickerOpen && (
        <Suspense fallback={null}>
          <RecordLinkPicker
            isOpen={linkPickerOpen}
            setIsOpen={setLinkPickerOpen}
            onChoose={linkSelection}
          />
        </Suspense>
      )}
    </div>
  );
};

export default RichTextInput;
