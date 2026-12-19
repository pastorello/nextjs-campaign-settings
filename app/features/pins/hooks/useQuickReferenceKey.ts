import { useEffect, type Dispatch, type SetStateAction } from "react";

import isQuickReferenceKey from "@/app/lib/utils/keyboard/isQuickReferenceKey";

/**
 * `p` toggles the drawer from anywhere outside a text field, unless another
 * dialog is open, which owns the keyboard (SPEC-040 §5.3, edge cases); ours,
 * when open, is the one dialog on the page, and `p` closes it.
 */
export default function useQuickReferenceKey(
  isOpen: boolean,
  setIsOpen: Dispatch<SetStateAction<boolean>>
) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isQuickReferenceKey(event)) return;
      if (!isOpen && document.querySelector('dialog[open], [role="dialog"]'))
        return;
      event.preventDefault();
      setIsOpen((wasOpen) => !wasOpen);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, setIsOpen]);
}
