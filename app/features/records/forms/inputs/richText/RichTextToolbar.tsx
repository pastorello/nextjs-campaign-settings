"use client";

import { Editor, useEditorState } from "@tiptap/react";
import { useTranslations } from "next-intl";
import clsx from "clsx";

import { useRovingFocus } from "@/app/lib/hooks/useRovingFocus";
import { selectToolbarState, toolbarActions } from "./toolbarActions";

interface RichTextToolbarProps {
  editor: Editor;
  /** Opens the record-link picker (T4); the link button is absent without it. */
  onRequestLink?: (() => void) | undefined;
}

/**
 * The formatted-text editor's toolbar (SPEC-019 §5.2), a WAI-ARIA toolbar:
 * one Tab stop, arrows and Home/End move between buttons. An unavailable
 * button stays focusable with `aria-disabled`, so arrowing never skips it.
 * Hand-rolled icon toggles with `aria-pressed`: no `Button` variant is one
 * (the TD-117 carve-out).
 */
export default function RichTextToolbar({
  editor,
  onRequestLink,
}: RichTextToolbarProps) {
  const t = useTranslations("common.richText");
  const state = useEditorState({ editor, selector: selectToolbarState });
  const actions = toolbarActions(editor, state, onRequestLink);
  const { onKeyDown, itemProps } = useRovingFocus(actions.length);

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
          {...itemProps(index)}
          type="button"
          aria-label={t(action.key)}
          title={t(action.key)}
          aria-pressed={action.isActive}
          aria-disabled={!action.isEnabled}
          // Keeps the editor's selection: the click must not blur it first.
          onMouseDown={(event) => event.preventDefault()}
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
