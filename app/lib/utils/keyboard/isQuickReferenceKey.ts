import isEditable from "./isEditable";

/** The key that opens and closes the quick-reference panel (SPEC-040 §5.3). */
export const QUICK_REFERENCE_KEY = "p";

/**
 * Whether a key press is the quick-reference panel's shortcut: a plain `p`,
 * outside a text field (SPEC-040 §5.3). With Shift, Ctrl, Alt or ⌘ held it is
 * not, so the browser's own shortcuts (⌘P, print) are left alone; nor is a
 * key held down and repeating, which would flicker the panel.
 */
export default function isQuickReferenceKey(event: KeyboardEvent): boolean {
  return (
    event.key === QUICK_REFERENCE_KEY &&
    !event.shiftKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.metaKey &&
    !event.repeat &&
    !isEditable(event.target)
  );
}
