/**
 * Whether a key pressed on `target` is text, not a shortcut: an input, a
 * textarea, a select, or anything content-editable (the rich-text editor).
 * The header's `/` (SPEC-037) and the quick-reference panel's `p`
 * (SPEC-040 §5.3) both leave such a key to the field.
 */
export default function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
  );
}
