"use client";

import { useContext, useEffect, useRef } from "react";
import { useEditor } from "@tiptap/react";

import richTextToEditorContent from "@/app/lib/utils/richText/richTextToEditorContent";
import editorHtmlToRichText from "@/app/lib/utils/richText/editorHtmlToRichText";
import DeletedRecordLinksContext from "@/app/features/richText/DeletedRecordLinksContext";
import richTextExtensions from "./richTextExtensions";

interface RichTextEditorOptions {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  attributes: Record<string, string>;
}

/**
 * The Tiptap editor behind `RichTextInput`, synced with its `value` prop:
 * - an edit emits the sanitised fragment, `""` when empty, and nothing for
 *   an untouched row;
 * - a `value` equal to what it last emitted is its own echo, anything else
 *   an outside reset that reloads the content;
 * - links to deleted records open unlinked, reloaded when that answer
 *   arrives late only if the DM has not typed yet (SPEC-019 T5);
 * - attributes (label, error) follow the props after mount.
 */
export function useRichTextEditor({
  value,
  onChange,
  placeholder,
  attributes,
}: RichTextEditorOptions) {
  const deleted = useContext(DeletedRecordLinksContext);
  const isEdited = useRef(false);
  const lastEmitted = useRef(value);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);
  const attributesKey = JSON.stringify(attributes);

  const editor = useEditor({
    extensions: richTextExtensions(placeholder),
    content: richTextToEditorContent(value, deleted),
    // Tiptap under Next: mount on the client after hydration.
    immediatelyRender: false,
    // No Markdown rules (SPEC-019 §3); shortcuts stay.
    enableInputRules: false,
    enablePasteRules: false,
    editorProps: { attributes },
    onUpdate: ({ editor: current }) => {
      isEdited.current = true;
      const next = editorHtmlToRichText(current.getHTML());
      if (next === lastEmitted.current) return;
      lastEmitted.current = next;
      onChangeRef.current(next);
    },
  });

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
    if (editor === null || value === lastEmitted.current) return;
    lastEmitted.current = value;
    isEdited.current = false;
    editor.commands.setContent(richTextToEditorContent(value, deleted), {
      emitUpdate: false,
    });
  }, [editor, value, deleted]);

  useEffect(() => {
    if (editor === null || isEdited.current || deleted.size === 0) return;
    editor.commands.setContent(
      richTextToEditorContent(lastEmitted.current, deleted),
      { emitUpdate: false }
    );
  }, [editor, deleted]);

  return editor;
}
