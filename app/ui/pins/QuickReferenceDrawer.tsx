"use client";

import {
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
} from "@headlessui/react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { Pin } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import isQuickReferenceKey, {
  QUICK_REFERENCE_KEY,
} from "@/app/lib/utils/keyboard/isQuickReferenceKey";

import QuickReferenceClose from "./QuickReferenceClose";

/**
 * The quick-reference panel's client shell (SPEC-040 §5.3): the header's
 * pin button, with a count badge, and the drawer it opens from the right
 * edge — 28rem on a laptop, the full width on a phone. It owns only whether
 * the drawer is open: what it lists is `children`, read on the server.
 *
 * `p` toggles it from anywhere on the page outside a text field
 * (`isQuickReferenceKey`), unless another dialog is open, which owns the
 * keyboard. The drawer is a modal dialog: focus moves to its heading and
 * stays inside while it is open, and Escape, the close button or `p` closes
 * it, returning focus to where it was. Being in the `[system]` layout, it
 * stays open across navigation within the dashboard; the layout keys it by
 * system, so switching the system closes it.
 */
export default function QuickReferenceDrawer({
  count,
  children,
}: {
  /** How many pins the panel lists: the button's badge. */
  count: number;
  children: ReactNode;
}) {
  const t = useTranslations("quickReference.panel");
  const [open, setOpen] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isQuickReferenceKey(event)) return;
      // Another dialog owns the keyboard (§5.3, edge cases); ours, when
      // open, is the one dialog on the page, and `p` closes it.
      if (!open && document.querySelector('dialog[open], [role="dialog"]'))
        return;
      event.preventDefault();
      setOpen((wasOpen) => !wasOpen);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("open", { count })}
        aria-keyshortcuts={QUICK_REFERENCE_KEY}
        aria-haspopup="dialog"
        aria-expanded={open}
        title={t("title")}
        data-testid="quick-reference-button"
        className="relative grid size-11 shrink-0 place-items-center rounded-md text-on-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-accent"
      >
        <Pin aria-hidden="true" className="size-6" />
        {count > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-0.5 right-0.5 min-w-5 rounded-full bg-surface-raised px-1 text-center text-sm/5 font-bold text-accent"
          >
            {count}
          </span>
        )}
      </button>
      {/* Mounted only while open, as `Modal` does: a closed Headless UI
          Dialog left in the tree stopped another dialog from making the page
          behind it inert (the map's reveal dialog, PR #517's CI). */}
      {open && (
        <Dialog
          open
          onClose={close}
          initialFocus={heading}
          className="relative z-1200"
        >
          <DialogBackdrop className="fixed inset-0 bg-ink/40" />
          <div className="fixed inset-0 flex justify-end">
            <DialogPanel
              data-testid="quick-reference-panel"
              className="flex size-full flex-col border-l border-rule bg-surface text-ink shadow-xl md:w-md"
            >
              <div className="flex flex-none items-center justify-between gap-4 border-b border-rule px-4 py-3">
                <DialogTitle
                  ref={heading}
                  tabIndex={-1}
                  className="font-display text-xl font-bold focus:outline-none"
                >
                  {t("title")}
                </DialogTitle>
                <button
                  type="button"
                  onClick={close}
                  aria-label={t("close")}
                  className="grid size-10 place-items-center rounded-md text-ink-muted hover:bg-surface-alt hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <XMarkIcon aria-hidden="true" className="size-6" />
                </button>
              </div>
              <div className="min-h-0 grow overflow-y-auto px-3 py-2">
                <QuickReferenceClose value={close}>
                  {children}
                </QuickReferenceClose>
              </div>
            </DialogPanel>
          </div>
        </Dialog>
      )}
    </>
  );
}
