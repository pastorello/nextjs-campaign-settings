"use client";

import {
  BoldIcon,
  Heading1Icon,
  Heading2Icon,
  ItalicIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  Redo2Icon,
  Undo2Icon,
  UnlinkIcon,
} from "lucide-react";
import {
  ComponentType,
  KeyboardEvent,
  SVGProps,
  useRef,
  useState,
} from "react";
import { Editor, useEditorState } from "@tiptap/react";
import { useTranslations } from "next-intl";
import clsx from "clsx";

interface ToolbarAction {
  key: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  /** Present on toggles only: drives `aria-pressed`. */
  isActive?: boolean;
  isEnabled: boolean;
  run: () => void;
}

interface RichTextToolbarProps {
  editor: Editor;
  /** Opens the record-link picker (T4); the link button is absent without it. */
  onRequestLink?: () => void;
}

/**
 * The formatted-text editor's toolbar (SPEC-019 §5.2): bold, italic, bulleted
 * and numbered lists, two heading levels (stored as `h3`/`h4`, shown as the
 * description's own first and second level), link to a record, remove link,
 * undo, redo.
 *
 * A WAI-ARIA toolbar: one Tab stop, arrow keys (and Home/End) move between
 * buttons — a roving `tabIndex`. Unavailable buttons stay focusable with
 * `aria-disabled` rather than `disabled`, so arrowing never skips over one
 * silently. Hand-rolled buttons rather than `BaseButton`: no variant is an
 * icon toggle with `aria-pressed` (the TD-117 carve-out).
 */
export default function RichTextToolbar({
  editor,
  onRequestLink,
}: RichTextToolbarProps) {
  const t = useTranslations("common.richText");
  const [focusIndex, setFocusIndex] = useState(0);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current.isActive("bold"),
      italic: current.isActive("italic"),
      bulletList: current.isActive("bulletList"),
      orderedList: current.isActive("orderedList"),
      heading3: current.isActive("heading", { level: 3 }),
      heading4: current.isActive("heading", { level: 4 }),
      recordLink: current.isActive("recordLink"),
      hasSelection: !current.state.selection.empty,
      canUndo: current.can().undo(),
      canRedo: current.can().redo(),
    }),
  });

  const chain = () => editor.chain().focus();

  const actions: ToolbarAction[] = [
    {
      key: "bold",
      Icon: BoldIcon,
      isActive: state.bold,
      isEnabled: true,
      run: () => chain().toggleBold().run(),
    },
    {
      key: "italic",
      Icon: ItalicIcon,
      isActive: state.italic,
      isEnabled: true,
      run: () => chain().toggleItalic().run(),
    },
    {
      key: "bulletList",
      Icon: ListIcon,
      isActive: state.bulletList,
      isEnabled: true,
      run: () => chain().toggleBulletList().run(),
    },
    {
      key: "orderedList",
      Icon: ListOrderedIcon,
      isActive: state.orderedList,
      isEnabled: true,
      run: () => chain().toggleOrderedList().run(),
    },
    {
      key: "heading",
      Icon: Heading1Icon,
      isActive: state.heading3,
      isEnabled: true,
      run: () => chain().toggleHeading({ level: 3 }).run(),
    },
    {
      key: "subheading",
      Icon: Heading2Icon,
      isActive: state.heading4,
      isEnabled: true,
      run: () => chain().toggleHeading({ level: 4 }).run(),
    },
    ...(onRequestLink === undefined
      ? []
      : [
          {
            key: "link",
            Icon: LinkIcon,
            isActive: state.recordLink,
            isEnabled: state.hasSelection,
            run: onRequestLink,
          },
        ]),
    {
      key: "unlink",
      Icon: UnlinkIcon,
      isEnabled: state.recordLink,
      run: () => chain().unsetRecordLink().run(),
    },
    {
      key: "undo",
      Icon: Undo2Icon,
      isEnabled: state.canUndo,
      run: () => chain().undo().run(),
    },
    {
      key: "redo",
      Icon: Redo2Icon,
      isEnabled: state.canRedo,
      run: () => chain().redo().run(),
    },
  ];

  const moveFocus = (index: number) => {
    const next = (index + actions.length) % actions.length;
    setFocusIndex(next);
    buttonRefs.current[next]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = {
      ArrowRight: focusIndex + 1,
      ArrowLeft: focusIndex - 1,
      Home: 0,
      End: actions.length - 1,
    };
    const target = moves[event.key];
    if (target === undefined) return;
    event.preventDefault();
    moveFocus(target);
  };

  return (
    <div
      role="toolbar"
      aria-label={t("toolbar")}
      onKeyDown={onKeyDown}
      className="flex flex-wrap gap-1 border-b border-rule p-1"
    >
      {actions.map((action, index) => (
        <button
          key={action.key}
          ref={(element) => {
            buttonRefs.current[index] = element;
          }}
          type="button"
          tabIndex={index === focusIndex ? 0 : -1}
          aria-label={t(action.key)}
          title={t(action.key)}
          aria-pressed={action.isActive}
          aria-disabled={!action.isEnabled}
          // Keeps the editor's selection: the click must not blur it first.
          onMouseDown={(event) => event.preventDefault()}
          onFocus={() => setFocusIndex(index)}
          onClick={() => {
            if (action.isEnabled) action.run();
          }}
          className={clsx(
            "rounded p-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-focus",
            action.isActive === true
              ? "bg-accent text-on-accent"
              : "text-ink hover:bg-surface-alt",
            !action.isEnabled && "cursor-not-allowed opacity-40"
          )}
        >
          <action.Icon aria-hidden="true" className="size-4" />
        </button>
      ))}
    </div>
  );
}
