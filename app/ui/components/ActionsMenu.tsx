"use client";

import {
  Menu,
  MenuButton,
  MenuItem,
  MenuItems,
  MenuSeparator,
} from "@headlessui/react";
import { EllipsisHorizontalIcon } from "@heroicons/react/24/outline";

/** One entry of an `ActionsMenu`: a button, or a link when it has `href`. */
export interface ActionsMenuItem {
  key: string;
  label: string;
  onSelect?: () => void;
  /** A plain `<a>`, for a download: `next/link` would prefetch the file. */
  href?: string;
  download?: boolean;
  disabled?: boolean;
  /** Destructive: drawn last, after a rule, in `danger`. */
  danger?: boolean;
}

const ITEM =
  "block w-full rounded-md px-3 py-2.5 text-left text-base text-ink data-disabled:opacity-50 data-focus:bg-surface-alt";

/**
 * A row's secondary actions behind one "⋯" button (SPEC-037 §5.6), shared
 * by the records' admin rows (`RowActionsMenu`) and the accounts table
 * (SPEC-038 T5). The destructive entries sit last, after a rule, in
 * `danger`. It only calls back: a dialog an entry opens lives outside the
 * menu, so closing the menu does not unmount it.
 */
export default function ActionsMenu({
  label,
  items,
}: {
  /** The button's accessible name; it should name the row's record. */
  label: string;
  items: ActionsMenuItem[];
}) {
  const safe = items.filter((item) => !item.danger);
  const danger = items.filter((item) => item.danger);

  const entry = (item: ActionsMenuItem) => (
    <MenuItem key={item.key} disabled={item.disabled ?? false}>
      {item.href !== undefined ? (
        <a
          href={item.href}
          download={item.download}
          className={`${ITEM}${item.danger ? " font-semibold text-danger" : ""}`}
        >
          {item.label}
        </a>
      ) : (
        <button
          type="button"
          className={`${ITEM}${item.danger ? " font-semibold text-danger" : ""}`}
          onClick={item.onSelect}
        >
          {item.label}
        </button>
      )}
    </MenuItem>
  );

  return (
    <Menu>
      <MenuButton
        aria-label={label}
        className="grid h-9 w-10 place-items-center rounded-md border border-rule-strong bg-surface-raised text-ink hover:bg-surface-alt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-open:bg-surface-alt"
      >
        <EllipsisHorizontalIcon aria-hidden="true" className="size-5" />
      </MenuButton>
      <MenuItems
        anchor="bottom end"
        className="z-[1100] w-56 rounded-lg border border-rule-strong bg-surface-raised p-1.5 shadow-lg [--anchor-gap:4px] focus:outline-none"
      >
        {safe.map(entry)}
        {safe.length > 0 && danger.length > 0 && (
          <MenuSeparator className="my-1.5 h-px bg-rule" />
        )}
        {danger.map(entry)}
      </MenuItems>
    </Menu>
  );
}
