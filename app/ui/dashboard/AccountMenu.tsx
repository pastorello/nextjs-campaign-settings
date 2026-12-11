"use client";

import { UserCircleIcon } from "@heroicons/react/24/outline";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import useGameSystem from "@/app/lib/hooks/useGameSystem";
import { dashboardPath } from "@/i18n/dashboardPath";
import { Link, usePathname } from "@/i18n/navigation";

import { ACCOUNT_MENU_ITEMS, isNavItemShown } from "./navSections";

/**
 * The header's account button (SPEC-037 §5.1): a disclosure holding the own
 * account, the credits, and whatever the header passes in — the language
 * switch and sign-out, which left the navigation for it. A disclosure, not
 * an ARIA menu: it holds a select and a form, which a menu cannot.
 */
export default function AccountMenu({
  player,
  children,
}: {
  player: boolean;
  children: ReactNode;
}) {
  const t = useTranslations("common.nav");
  const system = useGameSystem();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(pathname);
  const panelId = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  // Following one of its links closes it.
  if (open && openedAt !== pathname) setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-label={t("accountMenu")}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          setOpenedAt(pathname);
          setOpen((value) => !value);
        }}
        className="grid size-11 place-items-center rounded-full border-2 border-on-accent/60 bg-ink text-on-accent hover:border-on-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-accent"
      >
        <UserCircleIcon aria-hidden="true" className="size-7" />
      </button>
      {open && (
        <div
          id={panelId}
          className="absolute top-full right-0 z-[1100] mt-2 flex w-64 flex-col gap-2 rounded-lg border border-rule bg-surface-raised p-2 text-ink shadow-lg"
        >
          {ACCOUNT_MENU_ITEMS.filter((item) =>
            isNavItemShown(item, system, player)
          ).map((item) => (
            <Link
              key={item.key}
              href={dashboardPath(system, item.href)}
              className="flex min-h-11 items-center rounded-md px-3 text-base hover:bg-surface-alt hover:text-accent focus-visible:outline-2 focus-visible:outline-focus"
            >
              {t(item.key)}
            </Link>
          ))}
          <div className="border-t border-rule pt-2">{children}</div>
        </div>
      )}
    </div>
  );
}
