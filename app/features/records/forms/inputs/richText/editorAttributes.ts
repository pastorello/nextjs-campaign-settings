import clsx from "clsx";

interface EditorAttributesOptions {
  /** The visible label's id, naming the editor. */
  labelId: string | undefined;
  /** The field error's id; marks the editor invalid and describes it. */
  errorId: string | undefined;
  /** A taller box, for long-form content (TD-120). */
  isTall: boolean;
}

/**
 * The attributes Tiptap puts on the editable element: a multi-line textbox,
 * named by its label, described by its error, and styled for formatted text.
 */
export default function editorAttributes({
  labelId,
  errorId,
  isTall,
}: EditorAttributesOptions): Record<string, string> {
  return {
    role: "textbox",
    "aria-multiline": "true",
    ...(labelId === undefined ? {} : { "aria-labelledby": labelId }),
    ...(errorId === undefined
      ? {}
      : { "aria-describedby": errorId, "aria-invalid": "true" }),
    class: clsx(
      "overflow-y-auto px-[5px] py-1 focus:outline-none focus:bg-surface-alt",
      isTall ? "h-70" : "h-38",
      "space-y-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5",
      "[&_h3]:text-base [&_h3]:font-semibold [&_h4]:text-sm [&_h4]:font-semibold [&_strong]:font-semibold",
      "[&_a]:text-accent [&_a]:underline",
      "[&_p.is-editor-empty:first-child]:before:pointer-events-none [&_p.is-editor-empty:first-child]:before:float-left [&_p.is-editor-empty:first-child]:before:h-0 [&_p.is-editor-empty:first-child]:before:text-ink-muted [&_p.is-editor-empty:first-child]:before:content-[attr(data-placeholder)]"
    ),
  };
}
