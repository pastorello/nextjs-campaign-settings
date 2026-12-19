"use client";

import {
  lazy,
  Suspense,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { EditorContent, useEditor } from "@tiptap/react";

import MetaValue from "@/app/lib/definitions/types/MetaValue";
import isValidString from "@/app/lib/utils/validators/isValidString";
import richTextToEditorContent from "@/app/lib/utils/richText/richTextToEditorContent";
import editorHtmlToRichText from "@/app/lib/utils/richText/editorHtmlToRichText";
import DeletedRecordLinksContext from "@/app/features/richText/DeletedRecordLinksContext";

import RichTextToolbar from "./richText/RichTextToolbar";
import type { RecordLinkAttributes } from "./richText/recordLinkMark";
import richTextExtensions from "./richText/richTextExtensions";
import editorAttributes from "./richText/editorAttributes";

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
 * toolbar, a drop-in for `TextareaInput` — same props, same `onChange(string)`
 * contract — so it works in `EntityForm` through `InputComponent` and in the
 * ADR-0011 bespoke editors alike.
 *
 * - **In:** a stored value is opened with `richTextToEditorContent` — legacy
 *   plain text becomes one paragraph per line, formatted text is sanitised.
 *   Nothing is emitted until the DM edits, so an untouched plain-text row
 *   stays plain text.
 * - **Out:** every edit emits `editorHtmlToRichText(editor.getHTML())` — the
 *   sanitised fragment, or `""` for an editor with no text, exactly as an
 *   emptied textarea.
 * - **Markdown:** input and paste rules are off (SPEC-019 §3): typing
 *   `**bold**` or `- ` does nothing special. Shortcuts (Mod-B/I/Z) stay.
 * - **Record links (T4):** the link button opens `RecordLinkPicker` on the
 *   current selection; "remove link" unwraps the link under the cursor.
 * - **Deleted targets (T5):** a link whose record the page reports deleted
 *   (`DeletedRecordLinksContext`, set by the page's record-link provider)
 *   opens unlinked. When that answer arrives after mount (the map resolves
 *   client-side), the content is reloaded only if the DM has not typed yet.
 * - **SSR:** `immediatelyRender: false`, as Tiptap requires under Next —
 *   the editor mounts on the client after hydration.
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
  const attributesKey = JSON.stringify(attributes);
  const [linkPickerOpen, setLinkPickerOpen] = useState(false);
  const stringValue = typeof value === "string" ? value : "";
  const deleted = useContext(DeletedRecordLinksContext);
  // Whether the DM has changed the content since it was last loaded.
  const edited = useRef(false);

  // The last value this editor emitted: a `value` prop equal to it is our own
  // echo, anything else is an outside reset to load.
  const lastEmitted = useRef(stringValue);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const editor = useEditor({
    extensions: richTextExtensions(
      isValidString(placeholder) ? placeholder : ""
    ),
    content: richTextToEditorContent(stringValue, deleted),
    immediatelyRender: false,
    enableInputRules: false,
    enablePasteRules: false,
    editorProps: { attributes },
    onUpdate: ({ editor: current }) => {
      edited.current = true;
      const next = editorHtmlToRichText(current.getHTML());
      if (next === lastEmitted.current) return;
      lastEmitted.current = next;
      onChangeRef.current(next);
    },
  });

  // An error that arrives after mount reaches the editor's own attributes.
  useEffect(() => {
    if (editor === null) return;
    editor.setOptions({
      editorProps: {
        ...editor.options.editorProps,
        attributes: JSON.parse(attributesKey) as Record<string, string>,
      },
    });
  }, [editor, attributesKey]);

  useEffect(() => {
    if (editor === null || stringValue === lastEmitted.current) return;
    lastEmitted.current = stringValue;
    edited.current = false;
    editor.commands.setContent(richTextToEditorContent(stringValue, deleted), {
      emitUpdate: false,
    });
  }, [editor, stringValue, deleted]);

  useEffect(() => {
    if (editor === null || edited.current || deleted.size === 0) return;
    editor.commands.setContent(
      richTextToEditorContent(lastEmitted.current, deleted),
      { emitUpdate: false }
    );
  }, [editor, deleted]);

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
