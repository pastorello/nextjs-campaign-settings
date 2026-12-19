import type { ComponentType, SVGProps } from "react";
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
import type { Editor } from "@tiptap/react";

export interface ToolbarAction {
  key: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  /** Present on toggles only: drives `aria-pressed`. */
  isActive?: boolean;
  isEnabled: boolean;
  run: () => void;
}

/** What the toolbar reads from the editor on every transaction. */
export function selectToolbarState({ editor }: { editor: Editor }) {
  return {
    bold: editor.isActive("bold"),
    italic: editor.isActive("italic"),
    bulletList: editor.isActive("bulletList"),
    orderedList: editor.isActive("orderedList"),
    heading3: editor.isActive("heading", { level: 3 }),
    heading4: editor.isActive("heading", { level: 4 }),
    recordLink: editor.isActive("recordLink"),
    hasSelection: !editor.state.selection.empty,
    canUndo: editor.can().undo(),
    canRedo: editor.can().redo(),
  };
}

type ToolbarState = ReturnType<typeof selectToolbarState>;

const toggle = (
  key: string,
  Icon: ToolbarAction["Icon"],
  isActive: boolean,
  run: () => void
): ToolbarAction => ({ key, Icon, isActive, isEnabled: true, run });

/**
 * The toolbar's buttons in order (SPEC-019 §5.2). Headings are stored as
 * `h3`/`h4`, the description's own first and second level. The link button
 * exists only when a picker can be opened.
 */
export function toolbarActions(
  editor: Editor,
  state: ToolbarState,
  onRequestLink: (() => void) | undefined
): ToolbarAction[] {
  const chain = () => editor.chain().focus();
  return [
    toggle("bold", BoldIcon, state.bold, () => chain().toggleBold().run()),
    toggle("italic", ItalicIcon, state.italic, () =>
      chain().toggleItalic().run()
    ),
    toggle("bulletList", ListIcon, state.bulletList, () =>
      chain().toggleBulletList().run()
    ),
    toggle("orderedList", ListOrderedIcon, state.orderedList, () =>
      chain().toggleOrderedList().run()
    ),
    toggle("heading", Heading1Icon, state.heading3, () =>
      chain().toggleHeading({ level: 3 }).run()
    ),
    toggle("subheading", Heading2Icon, state.heading4, () =>
      chain().toggleHeading({ level: 4 }).run()
    ),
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
}
